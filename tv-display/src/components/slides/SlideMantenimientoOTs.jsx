import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wrench,
  User,
  ClipboardList,
  AlertTriangle,
  Loader2,
  Activity,
  Clock,
} from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 100, damping: 14 },
  },
  exit: {
    opacity: 0,
    y: -15,
    scale: 0.97,
    transition: { duration: 0.2 },
  },
};

const ESTADOS = {
  abierta: { label: 'ABIERTA', color: 'var(--col-brand)', bg: 'var(--col-brand-dim)' },
  en_progreso: { label: 'EN PROGRESO', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.12)' },
};

const PRIORIDADES = {
  critica: { label: 'CRÍTICA', color: '#ef4444' },
  alta: { label: 'ALTA', color: '#f59e0b' },
  media: { label: 'MEDIA', color: '#0ea5e9' },
  baja: { label: 'BAJA', color: 'var(--col-text-muted)' },
};

const PAGE_SIZE = 4;
const PAGE_INTERVAL = 5000;

const SlideMantenimientoOTs = ({ data, isLoading }) => {
  const [currentPage, setCurrentPage] = useState(0);

  const ots = Array.isArray(data?.listas?.ots_activas) ? data.listas.ots_activas : [];

  const pageCount = Math.max(1, Math.ceil(ots.length / PAGE_SIZE));
  const pages = [];
  for (let i = 0; i < ots.length; i += PAGE_SIZE) {
    pages.push(ots.slice(i, i + PAGE_SIZE));
  }

  // Página efectiva: se acota con módulo por si la lista se encoge (sin efectos).
  const page = currentPage % pageCount;

  useEffect(() => {
    if (pageCount <= 1) return;
    const interval = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % pageCount);
    }, PAGE_INTERVAL);
    return () => clearInterval(interval);
  }, [pageCount]);

  if (isLoading) return <LoadingState />;
  if (ots.length === 0) return <EmptyState />;

  const enProgreso = ots.filter((o) => o.estado === 'en_progreso').length;
  const abiertas = ots.length - enProgreso;
  const currentItems = pages[page] || [];

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
      {/* Cabecera de indicadores */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'var(--col-brand-dim)',
              border: '1px solid var(--col-brand-glow)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Wrench size={20} color="var(--col-brand)" />
          </div>
          <div>
            <h2
              style={{
                fontSize: 16,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--col-text-primary)',
                margin: 0,
              }}
            >
              Órdenes de Trabajo en Curso
            </h2>
            <p
              style={{
                fontSize: 10,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.2em',
                color: 'var(--col-text-muted)',
                margin: '2px 0 0',
              }}
            >
              Abiertas y en proceso
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginLeft: 'auto' }}>
          <StatChip label="Abiertas" value={abiertas} color="var(--col-brand)" />
          <StatChip label="En proceso" value={enProgreso} color="#0ea5e9" icon={Activity} />
          <StatChip label="Total activas" value={ots.length} color="var(--col-text-primary)" />
        </div>
      </div>

      {/* Listado paginado */}
      <div style={{ flex: 1, position: 'relative' }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            variants={containerVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            {currentItems.map((ot) => (
              <OtCard key={ot.id} ot={ot} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {pageCount > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, paddingTop: 6 }}>
          {Array.from({ length: pageCount }).map((_, idx) => (
            <div
              key={idx}
              style={{
                width: idx === page ? 20 : 8,
                height: 8,
                borderRadius: 4,
                background: idx === page ? 'var(--col-brand)' : 'var(--col-border-lg)',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const StatChip = ({ label, value, color, icon: Icon }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '6px 14px',
      borderRadius: 12,
      background: 'var(--col-gauge-track)',
      border: '1px solid var(--col-border)',
    }}
  >
    {Icon ? <Icon size={14} color={color} /> : null}
    <span style={{ fontSize: 20, fontWeight: 900, color, lineHeight: 1 }}>{value}</span>
    <span
      style={{
        fontSize: 9,
        fontWeight: 900,
        textTransform: 'uppercase',
        letterSpacing: '0.12em',
        color: 'var(--col-text-muted)',
      }}
    >
      {label}
    </span>
  </div>
);

const OtCard = ({ ot }) => {
  const estado = ESTADOS[ot.estado] || ESTADOS.abierta;
  const prio = PRIORIDADES[ot.prioridad] || PRIORIDADES.media;

  return (
    <motion.div
      variants={itemVariants}
      style={{
        background: 'var(--col-surface-md)',
        padding: '14px 22px',
        borderRadius: 16,
        border: '1px solid var(--col-border)',
        borderLeft: `6px solid ${prio.color}`,
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.04)',
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        minHeight: 80,
      }}
    >
      {/* Ícono / prioridad */}
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 12,
          background: prio.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {ot.prioridad === 'critica' ? (
          <AlertTriangle size={22} color="#ffffff" />
        ) : (
          <Wrench size={22} color="#ffffff" />
        )}
      </div>

      {/* Equipo + descripción */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
          <h3
            style={{
              fontSize: 18,
              fontWeight: 900,
              textTransform: 'uppercase',
              color: 'var(--col-text-primary)',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {ot.equipo}
          </h3>
          <span
            style={{
              fontSize: 9,
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: prio.color,
              padding: '2px 8px',
              borderRadius: 6,
              border: `1px solid ${prio.color}`,
              flexShrink: 0,
            }}
          >
            {prio.label}
          </span>
          {ot.codigo_ot ? (
            <span
              style={{
                fontSize: 10,
                fontWeight: 900,
                fontFamily: 'var(--font-mono)',
                letterSpacing: '0.04em',
                color: 'var(--col-brand)',
                background: 'var(--col-brand-dim)',
                border: '1px solid var(--col-brand-glow)',
                padding: '2px 8px',
                borderRadius: 6,
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}
            >
              {ot.codigo_ot}
            </span>
          ) : null}
        </div>
        <p
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--col-text-secondary)',
            margin: 0,
            lineHeight: 1.3,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {ot.descripcion || ot.tipo?.toUpperCase() || 'Sin descripción'}
        </p>
      </div>

      {/* Técnico asignado */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 14px',
          borderRadius: 12,
          background: 'var(--col-gauge-track)',
          border: '1px solid var(--col-border)',
          flexShrink: 0,
          minWidth: 150,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            background: ot.tecnico_nombre ? 'var(--col-brand-dim)' : 'transparent',
            border: ot.tecnico_nombre ? '1px solid var(--col-brand-glow)' : '1px dashed var(--col-border-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <User size={15} color={ot.tecnico_nombre ? 'var(--col-brand)' : 'var(--col-text-muted)'} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p
            style={{
              fontSize: 8,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.15em',
              color: 'var(--col-text-muted)',
              margin: 0,
            }}
          >
            Técnico
          </p>
          <p
            style={{
              fontSize: 12,
              fontWeight: 900,
              textTransform: 'uppercase',
              color: ot.tecnico_nombre ? 'var(--col-text-primary)' : 'var(--col-text-muted)',
              margin: '1px 0 0',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: 120,
            }}
          >
            {ot.tecnico_nombre || 'Sin asignar'}
          </p>
        </div>
      </div>

      {/* Estado */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 14px',
          borderRadius: 10,
          background: estado.bg,
          color: estado.color,
          border: `1px solid ${estado.color}`,
          flexShrink: 0,
        }}
      >
        {ot.estado === 'en_progreso' ? (
          <Loader2 size={12} className="animate-spin" />
        ) : (
          <Clock size={12} />
        )}
        <span style={{ fontSize: 10, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {estado.label}
        </span>
      </div>
    </motion.div>
  );
};

const LoadingState = () => (
  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 20 }}>
    <div style={{ width: 36, height: 36, border: '3px solid var(--col-border)', borderTopColor: 'var(--col-brand)', borderRadius: '50%' }} className="animate-spin" />
    <p style={{ color: 'var(--col-text-muted)', fontWeight: 800, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.2em' }}>Sincronizando Órdenes de Trabajo...</p>
  </div>
);

const EmptyState = () => (
  <div style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 20 }}>
    <div style={{ padding: 24, background: 'var(--col-brand-dim)', borderRadius: '50%', border: '1px solid var(--col-brand-glow)' }}>
      <ClipboardList size={48} color="var(--col-brand)" />
    </div>
    <div style={{ textAlign: 'center' }}>
      <h3 style={{ fontSize: 18, fontWeight: 900, color: 'var(--col-text-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Sin órdenes activas
      </h3>
      <p style={{ color: 'var(--col-text-muted)', fontWeight: 600, fontSize: 13, marginTop: 6, maxWidth: 420 }}>
        No hay órdenes de trabajo abiertas ni en proceso en este momento.
      </p>
    </div>
  </div>
);

export default SlideMantenimientoOTs;
