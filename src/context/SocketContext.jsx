import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { API_BASE_URL } from '../config/api-config';

const API_URL = API_BASE_URL;

/* ── Connection status enum ── */
export const WS_STATUS = {
  CONNECTING: 'connecting',
  CONNECTED:  'connected',
  DISCONNECTED: 'disconnected',
  ERROR: 'error',
};

const SocketContext = createContext(null);

// Empresa de la TV según la URL (?empresa_id=N). Es estable durante la vida de la pantalla.
const getUrlEmpresaId = () => {
  if (typeof window === 'undefined') return null;
  const urlParams = new URLSearchParams(window.location.search);
  const empresaParam = urlParams.get('empresa_id');
  return empresaParam ? Number(empresaParam) : null;
};

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const wasDisconnectedRef = useRef(false);
  const [status, setStatus] = useState(WS_STATUS.CONNECTING);
  const [lastEvent, setLastEvent] = useState(null);
  const [configVersion, setConfigVersion] = useState(0);
  const [tvConfig, setTvConfig] = useState({ empresa_id: null, maquina_id: null, maquina_nombre: null, slides_config: null, slide_duration_ms: 16000 });

  // Auto-recarga preventiva si la desconexión se prolonga más de 20 segundos
  useEffect(() => {
    let reloadTimer = null;
    if (status === WS_STATUS.DISCONNECTED || status === WS_STATUS.ERROR) {
      reloadTimer = setTimeout(() => {
        console.log('[Socket] Desconexión prolongada detectada. Recargando para restaurar transmisión...');
        window.location.reload();
      }, 20000);
    }
    return () => {
      if (reloadTimer) clearTimeout(reloadTimer);
    };
  }, [status]);

  useEffect(() => {
    const socket = io(API_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus(WS_STATUS.CONNECTED);

      // Si veníamos de estar desconectados, forzar recarga para asegurar sincronización limpia
      if (wasDisconnectedRef.current) {
        wasDisconnectedRef.current = false;
        console.log('[Socket] Reconectado. Recargando página para sincronizar...');
        window.location.reload();
        return;
      }

      // 1. Verificar si estamos en modo vista previa vía URL
      const urlParams = new URLSearchParams(window.location.search);
      const previewUid = urlParams.get('preview_uid');

      let tvUid;
      if (previewUid) {
        tvUid = previewUid;
        console.log(`[Socket] Modo Vista Previa Activo: ${tvUid}`);
      } else {
        // 2. Auto-identificación normal de la TV
        tvUid = localStorage.getItem('tv_uid');
        if (!tvUid) {
          tvUid = `TV-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
          localStorage.setItem('tv_uid', tvUid);
        }
      }

      console.log(`[Socket] Identificando TV: ${tvUid}`, getUrlEmpresaId() ? `(empresa_id=${getUrlEmpresaId()})` : '');
      socket.emit('tv:identify', {
        uid: tvUid,
        empresa_id: getUrlEmpresaId(),
        departamento_id: 2,
        informacion: previewUid ? `VISTA PREVIA - ADMIN` : `TV Display - ${tvUid}`
      });
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Desconectado');
      setStatus(WS_STATUS.DISCONNECTED);
      wasDisconnectedRef.current = true;
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket] Error de conexión:', err);
      setStatus(WS_STATUS.ERROR);
      wasDisconnectedRef.current = true;
    });

    socket.on('tv:config', (config) => {
      console.log('[Socket] Nueva configuración recibida:', config);
      setTvConfig({
        empresa_id: config?.empresa_id ?? getUrlEmpresaId() ?? null,
        maquina_id: config?.maquina_id ?? null,
        maquina_nombre: config?.maquina_nombre ?? null,
        ...config,
      });
    });

    socket.on('configuracion_actualizada', (data) => {
      const incoming = data?.config;
      if (incoming && (incoming.slides_config || incoming.slide_duration_ms)) {
        setTvConfig((prev) => ({
          ...prev,
          ...incoming,
          empresa_id: incoming.empresa_id ?? prev.empresa_id,
          maquina_id: incoming.maquina_id ?? prev.maquina_id,
          maquina_nombre: incoming.maquina_nombre ?? prev.maquina_nombre,
        }));
      }
      setConfigVersion((version) => version + 1);
      setLastEvent({ type: 'configuracion_actualizada', data, ts: Date.now() });
    });

    /* ─ Domain events ─ */
    const EVENTS = [
      'production-update', 'parada-update', 'velocidad-update', 'info-update',
      'produccion-info-update',
      'morrocel-info-update', 'morrocel-produccion-info-update',
      'morrocel-produccion-data-update',
      'mantenimiento-update', 'telemetria-update'
    ];
    EVENTS.forEach(evt =>
      socket.on(evt, (data) => setLastEvent({ type: evt, data, ts: Date.now() }))
    );

    return () => socket.disconnect();
  }, []);

  const value = {
    socket: socketRef.current,
    status,
    lastEvent,
    configVersion,
    tvConfig,
    emit: (event, data) => socketRef.current?.emit(event, data),
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside <SocketProvider>');
  return ctx;
};
