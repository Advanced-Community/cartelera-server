import React from 'react';
import {
  AlertTriangle,
  Gauge as GaugeIcon,
  Thermometer,
  Warehouse,
  Droplets,
  Droplet,
  PlugZap,
  Plug,
  Cable,
  Unplug,
  Zap,
  Power,
  Waves,
  Percent,
  Scaling,
  Activity,
  Cog,
  ThermometerSun,
  Snowflake,
  Disc,
  Disc2,
} from 'lucide-react';
import {
  getWidgetRuntimeMeta,
  resolveWidgetValue,

  getTelemetriaVariable,
  getZona,
  isAlerta,
  LAYOUTS_MANTENIMIENTO,
} from '../../data/widgetRegistry';
import { obtenerHistorial } from '../../data/telemetryHistory';
import SlideIndustrialScreen from './SlideIndustrialScreen';

const num = (n, d = 0) => {
  if (typeof n === 'string' && n.trim() !== '' && !Number.isFinite(Number(n.replace(',', '.')))) return n;
  return Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
};

const PRIORIDAD_COLOR = {
  critica: 'var(--col-danger)',
  alta: 'var(--col-warn)',
  media: 'var(--col-info)',
  baja: 'var(--col-text-muted)',
};

const ESTADO_LABEL = {
  abierta: 'ABIERTA',
  en_progreso: 'EN PROGRESO',
  en_espera: 'EN ESPERA',
  cerrada: 'CERRADA',
};

const ICONOS = {
  gauge: GaugeIcon,
  thermometer: Thermometer,
  'thermometer-sun': ThermometerSun,
  warehouse: Warehouse,
  droplets: Droplets,
  droplet: Droplet,
  'plug-zap': PlugZap,
  plug: Plug,
  cable: Cable,
  unplug: Unplug,
  zap: Zap,
  power: Power,
  waves: Waves,
  percent: Percent,
  scaling: Scaling,
  activity: Activity,
  cog: Cog,
  snowflake: Snowflake,
  disc: Disc,
  'disc-2': Disc2,
};

function acentoDe(meta) {
  if (meta.alertaActiva) return 'var(--col-danger)';
  return meta.acento || 'var(--col-brand)';
}

function Card({ children, big, style }) {
  return (
    <div
      style={{
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--col-surface-md)',
        border: '1px solid var(--col-border-lg)',
        borderRadius: big ? 24 : 18,
        padding: big ? '20px 26px' : '16px 20px',
        boxShadow: 'var(--shadow-glass)',
        overflow: 'hidden',
        position: 'relative',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

  function IconBadge({ meta, big }) {
    const color = acentoDe(meta);
    const Icono = meta.icono ? ICONOS[meta.icono] : null;
    if (!Icono) return null;
    const box = big ? 46 : 30;
    return (
      <span
        style={{
          position: 'relative',
          width: box,
          height: box,
          borderRadius: big ? 14 : 10,
          flex: '0 0 auto',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <span style={{ position: 'absolute', inset: 0, background: color, opacity: 0.16 }} />
        <span style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: `inset 0 0 0 1.5px ${color}`, opacity: 0.38 }} />
        <Icono size={big ? 26 : 17} strokeWidth={2.25} style={{ position: 'relative', color }} />
      </span>
    );
  }

  function WidgetHeader({ meta, big }) {
    const color = acentoDe(meta);
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: big ? 10 : 8, minHeight: big ? 46 : 30 }}>
        <IconBadge meta={meta} big={big} />
        <p
          style={{
            margin: 0,
            fontSize: big ? 12 : 10,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: color,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
        >
          {meta.alertaActiva ? <AlertTriangle size={12} style={{ color, flex: '0 0 auto' }} /> : null}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{meta.label}</span>
          {meta.alertaActiva ? <span style={{ flex: '0 0 auto' }}>&nbsp;· fuera de rango</span> : null}
        </p>
      </div>
    );
  }

  function Sparkline({ datos, color, big }) {
    const W = 320;
    const H = big ? 64 : 42;
    const min = Math.min(...datos);
    const max = Math.max(...datos);
    const plano = max - min < 1e-9;
    const paso = datos.length > 1 ? W / (datos.length - 1) : W;
    const puntos = datos.map((v, i) => {
      const y = plano ? H / 2 : H - 3 - ((v - min) / (max - min)) * (H - 6);
      return `${(i * paso).toFixed(1)},${y.toFixed(1)}`;
    });
    const linea = puntos.join(' ');
    return (
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: H, display: 'block', marginTop: 6 }}
      >
        <polygon points={`0,${H} ${linea} ${W},${H}`} fill={color} opacity="0.14" />
        <polyline points={linea} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    );
  }

function BigNumber({ meta, value, big }) {
    const alert = meta.alertaActiva !== undefined ? meta.alertaActiva : meta.alerta && Number(value) > 0;
    const zona = meta.zona;
    const colorNumero = zona ? zona.color : alert ? 'var(--col-danger)' : 'var(--col-text-primary)';
    const historial = meta.telemetria ? obtenerHistorial(meta.variable) : [];
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 12, minHeight: 0 }}>
        <span
          className="stat-number"
          style={{
            fontSize: big ? 88 : 46,
            fontWeight: 900,
            lineHeight: 1,
            color: colorNumero,
          }}
        >
          {num(value, meta.decimales ?? (meta.tipo === 'count' && !Number.isInteger(Number(value)) ? 1 : 0))}
        </span>
        {meta.unidad ? (
          <span
            style={{
              fontSize: big ? 20 : 14,
              fontWeight: 800,
              color: acentoDe(meta),
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}
          >
            {meta.unidad}
          </span>
        ) : null}
      </div>
      {historial.length > 1 ? (
        <Sparkline datos={historial} color={zona ? zona.color : acentoDe(meta)} big={big} />
      ) : null}
    </Card>
  );
}

function Gauge({ meta, value, big }) {
  const target = Number(meta.meta) > 0 ? Number(meta.meta) : null;
  const ratio = target ? Math.min(Number(value) / target, 1) : 1;
  const over = meta.alertaActiva !== undefined ? meta.alertaActiva : target ? Number(value) > target : false;
  const color = meta.alertaActiva ? 'var(--col-danger)' : meta.zona ? meta.zona.color : over ? 'var(--col-danger)' : meta.acento || 'var(--col-brand)';
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: big ? 28 : 16, minHeight: 0 }}>
        <div
          style={{
            width: big ? 130 : 84,
            height: big ? 130 : 84,
            flex: '0 0 auto',
            borderRadius: '50%',
            background: `conic-gradient(${color} ${ratio * 360}deg, var(--col-gauge-track) ${ratio * 360}deg)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '76%',
              height: '76%',
              borderRadius: '50%',
              background: 'var(--col-surface-md)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span className="stat-number" style={{ fontSize: big ? 34 : 24, fontWeight: 900, color }}>
              {num(value, meta.decimales ?? 1)}
            </span>
            {meta.unidad ? (
              <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--col-text-muted)' }}>{meta.unidad}</span>
            ) : null}
          </div>
        </div>
        {target ? (
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--col-text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            Meta: {num(target, 1)} {meta.unidad}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function Donut({ meta, value, big }) {
  const prev = Number(value?.preventivos ?? 0);
  const corr = Number(value?.correctivos ?? 0);
  const pct = Number(value?.pct_preventivo ?? 0);
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: big ? 28 : 16, minHeight: 0 }}>
        <div
          style={{
            width: big ? 130 : 84,
            height: big ? 130 : 84,
            flex: '0 0 auto',
            borderRadius: '50%',
            background: `conic-gradient(var(--col-brand) ${pct * 3.6}deg, var(--col-danger) ${pct * 3.6}deg)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '70%',
              height: '70%',
              borderRadius: '50%',
              background: 'var(--col-surface-md)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span className="stat-number" style={{ fontSize: big ? 32 : 22, fontWeight: 900, color: 'var(--col-brand)' }}>
              {pct}%
            </span>
            <span style={{ fontSize: 8, fontWeight: 800, color: 'var(--col-text-muted)' }}>PREVENTIVO</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--col-brand)', letterSpacing: '0.06em' }}>
            ● PREVENTIVOS: {num(prev)}
          </span>
          <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--col-danger)', letterSpacing: '0.06em' }}>
            ● CORRECTIVOS: {num(corr)}
          </span>
        </div>
      </div>
    </Card>
  );
}

function BarRanking({ meta, value, big }) {
  const rows = Array.isArray(value) ? value : [];
  const max = Math.max(1, ...rows.map((r) => Number(r.total ?? 0)));
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10, minHeight: 0, overflow: 'hidden' }}>
        {rows.length === 0 ? (
          <EmptyRow />
        ) : (
          rows.slice(0, big ? 8 : 6).map((r) => (
            <div key={r.equipo} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  flex: '0 0 40%',
                  fontSize: 12,
                  fontWeight: 800,
                  color: 'var(--col-text-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {r.equipo}
              </span>
              <div style={{ flex: 1, height: 12, borderRadius: 6, background: 'var(--col-gauge-track)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${(Number(r.total ?? 0) / max) * 100}%`,
                    height: '100%',
                    borderRadius: 6,
                    background: 'var(--col-brand)',
                    transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
              <span className="stat-number" style={{ flex: '0 0 64px', textAlign: 'right', fontSize: 15, fontWeight: 900, color: 'var(--col-text-primary)' }}>
                {num(r.total)} {meta.unidad}
              </span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function TableList({ meta, value, big }) {
  const rows = Array.isArray(value) ? value : [];
  const conCodigo = rows.some((r) => r.codigo_ot);
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', marginTop: 10 }}>
        {rows.length === 0 ? (
          <EmptyRow />
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {rows.slice(0, big ? 14 : 8).map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--col-border-lg)' }}>
                  {conCodigo && (
                    <td style={{ padding: '6px 8px 6px 0', fontSize: 10, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-brand)', whiteSpace: 'nowrap' }}>
                      {r.codigo_ot || '—'}
                    </td>
                  )}
                  <td style={{ padding: '6px 8px 6px 0', fontSize: 12, fontWeight: 800, color: 'var(--col-text-primary)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {r.equipo}
                  </td>
                  <td style={{ padding: '6px 8px', fontSize: 11, color: 'var(--col-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 320 }}>
                    {r.descripcion}
                  </td>
                  <td style={{ padding: '6px 8px', fontSize: 10, fontWeight: 900, letterSpacing: '0.06em', color: PRIORIDAD_COLOR[r.prioridad] || 'var(--col-text-muted)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {r.prioridad}
                  </td>
                  <td style={{ padding: '6px 0 6px 8px', fontSize: 10, fontWeight: 800, color: 'var(--col-text-muted)', textTransform: 'uppercase', whiteSpace: 'nowrap', textAlign: 'right' }}>
                    {ESTADO_LABEL[r.estado] || r.estado}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}

function LineSerie({ meta, value, big }) {
  const rows = Array.isArray(value) ? value : [];
  const totals = rows.map((r) => Number(r.total ?? 0));
  const max = Math.max(1, ...totals);
  const W = 600;
  const H = big ? 220 : 140;
  const step = rows.length > 1 ? W / (rows.length - 1) : W;
  const points = totals.map((t, i) => `${i * step},${H - (t / max) * (H - 10)}`).join(' ');
  const area = `0,${H} ${points} ${W},${H}`;
  return (
    <Card big={big}>
      <WidgetHeader meta={meta} big={big} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', marginTop: 8 }}>
        {rows.length === 0 ? (
          <EmptyRow />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            <polygon points={area} fill="var(--col-brand-dim)" stroke="none" />
            <polyline points={points} fill="none" stroke="var(--col-brand)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
    </Card>
  );
}

function EmptyRow() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
        Sin datos
      </span>
    </div>
  );
}

const RENDERERS = {
  'big-number': BigNumber,
  card: BigNumber,
  gauge: Gauge,
  donut: Donut,
  bar: BarRanking,
  table: TableList,
  line: LineSerie,
};

/* Velocidad línea — número + pastilla de estado + barra 0–120 rpm */
function VelocidadLineaCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 120 };
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max(valor / ref.max, 0), 1);
  const detenido = valor === 0;
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', justifyContent: 'center' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <span style={{ fontSize: big ? 56 : 30, fontWeight: 900, fontFamily: 'var(--font-mono)', color: detenido ? '#94a3b8' : 'var(--col-text-primary)' }}>
            {num2(valor, 0)}
          </span>
          <span style={{ fontSize: big ? 20 : 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            rpm
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: `1px solid ${detenido ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.2)' }}` }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: detenido ? '#94a3b8' : '#22c55e', boxShadow: detenido ? 'none' : `0 0 12px #22c55e` }} />
          <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: detenido ? '#94a3b8' : '#22c55e' }}>
            {detenido ? 'LÍNEA DETENIDA' : 'LÍNEA ACTIVA'}
          </span>
        </div>
        <div style={{ position: 'relative', width: '100%', height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct * 100}%`, background: detenido ? 'rgba(148,163,184,0.5)' : 'rgba(255,255,255,0.9)' }} />
          <div style={{ position: 'absolute', left: `${Math.min(pct, 0.995) * 100}%`, top: -3, bottom: -3, width: 3, background: '#ffffff', boxShadow: '0 0 10px rgba(255,255,255,0.7)', borderRadius: 2 }} />
        </div>
      </div>
    </Card>
  );
}

/* Medidor simple — número grande + unidad de familia + marca de agua */
function MedidorSimpleCard({ lectura, variable, big }) {
  const ref = REF[variable] || {};
  const valor = Number(lectura.valor ?? 0);
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: big ? 48 : 26, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
              {num2(valor, ref.max && ref.max < 2 ? 3 : 1)}
            </span>
            <span style={{ fontSize: big ? 18 : 12, fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {variable === 'curex_corriente' ? 'A' : ''}
            </span>
          </div>
          <span style={{ fontSize: big ? 26 : 16 }}>{'⚡'}</span>
        </div>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
          Medición en línea
        </div>
      </div>
    </Card>
  );
}

/* Factor de potencia — donut 0–100 % */
function FactorCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 1 };
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max((valor - ref.min) / (ref.max - ref.min), 0), 1);
  const color = pct > 0.9 ? '#22c55e' : pct > 0.7 ? '#fbbf24' : '#ef4444';
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: big ? 48 : 26, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
            {num2(valor, 2)}
          </span>
          <span style={{ fontSize: big ? 18 : 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            FP
          </span>
        </div>
        <DonutGauge valor={pct * 100} max={100} />
        <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.06em', color: color, textTransform: 'uppercase' }}>
          {num2(pct * 100, 0)}% de potencia activa
        </div>
      </div>
    </Card>
  );
}

/* Frecuencia — número + pastilla de estabilidad + arco de referencia */
function FrecuenciaCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 58.8, max: 61.2 };
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max((valor - ref.min) / (ref.max - ref.min), 0), 1);
  const estable = pct >= 0 && pct <= 1;
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', justifyContent: 'center' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <span style={{ fontSize: big ? 56 : 30, fontWeight: 900, fontFamily: 'var(--font-mono)', color: estable ? 'var(--col-text-primary)' : '#ef4444' }}>
            {num2(valor, 2)}
          </span>
          <span style={{ fontSize: big ? 20 : 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            Hz
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: `1px solid ${estable ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)' }}` }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: estable ? '#22c55e' : '#ef4444', boxShadow: estable ? `0 0 12px #22c55e` : 'none' }} />
          <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: estable ? '#22c55e' : '#ef4444' }}>
            {estable ? 'FRECUENCIA ESTABLE' : 'FUERA DE RANGO'}
          </span>
        </div>
      </div>
    </Card>
  );
}

/* Nivel de tanque — número + medidor de bloques secuenciales */
function NivelCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 100 };
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max((valor - ref.min) / (ref.max - ref.min), 0), 1);
  const llenos = Math.round(pct * 10);
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: big ? 34 : 20, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
              {num2(valor, 0)}
            </span>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#2dd4bf' }}>
              Nivel TAP
            </span>
          </div>
          <span style={{ fontSize: big ? 26 : 16 }}>{'💧'}</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} style={{ flex: 1, height: big ? 16 : 10, borderRadius: 3, background: i < llenos ? '#2dd4bf' : 'rgba(255,255,255,0.08)', opacity: i < llenos ? 1 : 0.45 }} />
          ))}
        </div>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
          Rango 0–100 · {llenos * 10}% del tanque
        </div>
      </div>
    </Card>
  );
}

const CUSTOM_TELEMETRIA = {};

function Widget({ widget, bundle, big }) {
  const meta = getWidgetRuntimeMeta(widget);
  if (!meta) return null;

  // Telemetría: "sin lectura" es un estado propio (aún no llegó el dato del IGSA)
  // y la alerta depende del umbral configurado, no de que el valor sea > 0.
  const lectura = meta.telemetria ? getTelemetriaVariable(bundle, widget.key) : null;
  if (meta.telemetria && (!lectura || lectura.valor === null)) {
    return (
      <Card big={big}>
        <WidgetHeader meta={meta} big={big} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            Sin lectura
          </span>
        </div>
      </Card>
    );
  }

  const Custom = CUSTOM_TELEMETRIA[widget.key];
  if (Custom) {
    return (
      <Card big={big} style={{ borderColor: lectura.fuera_de_rango ? 'var(--col-danger)' : undefined }}>
        <WidgetHeader meta={meta} big={big} />
        <Custom lectura={lectura} variable={widget.key} big={big} />
      </Card>
    );
  }

  const value = resolveWidgetValue(bundle, widget.key);
  const esTexto = typeof value === 'string' && value.trim() !== '' && !Number.isFinite(Number(value.replace(',', '.')));
  const Renderer = esTexto ? BigNumber : RENDERERS[widget.formato] || RENDERERS[meta.formatoDefault] || BigNumber;
  return (
    <Renderer
      meta={{
        ...meta,
        meta: widget.meta,
        alertaActiva: meta.telemetria ? isAlerta(bundle, widget.key) : undefined,
        zona: meta.telemetria ? getZona(bundle, widget.key) : null,
      }}
      value={value}
      big={big}
    />
  );
}

function layoutStyle(layout) {
  switch (layout) {
    case 'grid2':
      return { display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 18 };
    case 'grid3':
      return { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 18 };
    case 'table':
      return { display: 'grid', gridTemplateColumns: '1fr', gap: 18 };
    case 'hud':
    default:
      return { display: 'grid', gridTemplateColumns: '2fr 1fr', gridTemplateRows: '1fr 1fr', gap: 18 };
  }
}

export default function SlideWidgetScreen({ data, screen, isLoading }) {
  const safeScreen = React.useMemo(() => {
    const base = screen || {};
    return {
      ...base,
      label: base.label || 'PANTALLA',
      layout: LAYOUTS_MANTENIMIENTO[base.layout] ? base.layout : 'grid2',
      widgets: Array.isArray(base.widgets) ? base.widgets.filter((w) => w && w.visible !== false) : [],
    };
  }, [screen]);
  const isHud = safeScreen.layout === 'hud' || !LAYOUTS_MANTENIMIENTO[safeScreen.layout];

  if (safeScreen.layout === 'industrial' || safeScreen.theme === 'industrial') {
    return <SlideIndustrialScreen data={data} screen={safeScreen} isLoading={isLoading} />;
  }

  return (
    <section style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px 24px', boxSizing: 'border-box' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', margin: 0 }}>
              MANTENIMIENTO
            </p>
            <h2 style={{ fontSize: 20, margin: 0, color: 'var(--col-text-primary)', fontWeight: 900, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              {safeScreen.label}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {data?._demo ? (
              <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--col-info)', padding: '4px 10px', borderRadius: 8, border: '1px solid var(--col-info)' }}>
                Simulación
              </span>
            ) : null}
            {data?.mes ? (
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
                {data.mes}
              </span>
            ) : null}
          </div>
        </header>

        {isLoading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--col-text-muted)' }}>
              Cargando…
            </span>
          </div>
        ) : safeScreen.widgets.length === 0 ? (
          <Card big>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <AlertTriangle size={18} color="var(--col-warn)" />
              <span style={{ fontSize: 14, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--col-text-muted)' }}>
                Pantalla sin widgets configurados
              </span>
            </div>
          </Card>
        ) : (
          <div style={{ ...layoutStyle(safeScreen.layout), flex: 1, minHeight: 0 }}>
            {safeScreen.widgets.map((widget, i) => {
              const isBigFirst = isHud && i === 0;
              const style = isBigFirst ? { gridRow: '1 / span 2', gridColumn: '1' } : undefined;
              const anim = widget.animacion && widget.animacion !== 'auto'
                ? ` ind-anim--${widget.animacion}`
                : '';
              return (
                <div key={`${widget.key}-${i}`} className={`tv-widget-slot${anim}`} style={{ minHeight: 0, minWidth: 0, ...style }}>
                  <Widget widget={widget} bundle={data} big={isBigFirst} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ═════════════════════════════════════════════════════════════════
   Tarjetas industriales de telemetría — vista PLANTA + CONGELACIÓN
   ════════════════════════════════════════════════════════════════ */

function num2(n, d = 0) {
  return Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
}

const REF = {
  evar_volt: { min: 0, max: 520 },
  curex_tension_ll: { min: 372.4, max: 387.6 },
  curex_tension_ln: { min: 215.6, max: 224.4 },
  morrocel_tension_l12: { min: 13524, max: 14076 },
  morrocel_tension_l23: { min: 13524, max: 14076 },
  morrocel_tension_l31: { min: 13524, max: 14076 },
  evar_kva: { min: 0, max: 350 },
  curex_kva: { min: 0, max: 350 },
  morrocel_kva: { min: 0, max: 400 },
  dse8620_rpm: { min: 0, max: 2000 },
  velocidad_rpm: { min: 0, max: 2000 },
  cxnfgwk: { min: 0, max: 100 },
  cxnfcal1: { min: 0, max: 40 },
  cxnfcal2: { min: 0, max: 40 },
  temp_refrigerante: { min: 0, max: 65 },
  curex_temp_galpon: { min: 20, max: 26 },
  temp_agua_helada: { min: 0, max: 80 },
  dse8620_temp: { min: 0, max: 110 },
  tap_nivel: { min: 0, max: 100 },
  curex_factor_potencia: { min: 0, max: 1 },
  morrocel_factor_potencia: { min: 0, max: 1 },
  curex_frecuencia: { min: 58.8, max: 61.2 },
};

/* 1. Voltaje — número grande + barra segmentada de estabilidad (rango configurable por variable) */
function VoltajeCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 520 };
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max((valor - ref.min) / (ref.max - ref.min), 0), 1);
  const medio = (ref.min + ref.max) / 2;
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: big ? 56 : 30, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
              {num2(valor, 1)}
            </span>
            <span style={{ fontSize: big ? 20 : 13, fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              V
            </span>
          </div>
          <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            Línea de planta
          </span>
        </div>
        <div style={{ position: 'relative', width: '100%', height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '60%', background: 'rgba(56,189,248,0.25)' }} />
          <div style={{ position: 'absolute', left: '60%', top: 0, bottom: 0, width: '25%', background: 'rgba(251,191,36,0.45)' }} />
          <div style={{ position: 'absolute', left: '85%', top: 0, bottom: 0, width: '15%', background: 'rgba(239,68,68,0.55)' }} />
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct * 100}%`, background: 'rgba(255,255,255,0.9)' }} />
          <div style={{ position: 'absolute', left: `${Math.min(pct, 0.995) * 100}%`, top: -3, bottom: -3, width: 3, background: '#ffffff', boxShadow: '0 0 10px rgba(255,255,255,0.7)', borderRadius: 2 }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
          <span>{num2(ref.min, 1)} V</span>
          <span>{num2(medio, 1)} V</span>
          <span>{num2(ref.max, 1)} V</span>
        </div>
      </div>
    </Card>
  );
}

/* Donut gauge de capacidad (usado por Potencia) */
function DonutGauge({ valor, max = 100 }) {
  const pct = Math.min(Math.max(Number(valor) / max, 0), 1);
  const angulo = pct * 360;
  const grande = angulo > 180 ? 1 : 0;
  const endX = 60 + 40 * Math.cos((angulo - 90) * Math.PI / 180);
  const endY = 60 + 40 * Math.sin((angulo - 90) * Math.PI / 180);
  const d = `M 60 20 A 40 40 0 ${grande} 1 ${endX} ${endY}`;
  const color = pct > 0.85 ? '#ef4444' : pct > 0.6 ? '#fbbf24' : '#22c55e';
  return (
    <svg width="110" height="110" viewBox="0 0 120 120" style={{ display: 'block' }}>
      <circle cx="60" cy="60" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
      <path d={d} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <text x="60" y="64" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="14" fontWeight="900" fill={color}>
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

/* 2. Potencia Sub Equipos Aux — número grande + donut de carga */
function PotenciaCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 100 };
  const valor = Number(lectura.valor ?? 0);
  const max = ref.max;
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: big ? 48 : 26, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
              {num2(valor, 1)}
            </span>
            <span style={{ fontSize: big ? 18 : 12, fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              kVA
            </span>
            <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
              Sub equipos auxiliares
            </span>
          </div>
          <DonutGauge valor={valor} max={max} />
        </div>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)', textAlign: 'center' }}>
          Capacidad de referencia {max} kVA
        </div>
      </div>
    </Card>
  );
}

/* 3. RPM Generador Equipos Aux — valor + pastilla de estado SYSTEM STOPPED/RUNNING */
function RpmCard({ lectura, big }) {
  const valor = Number(lectura.valor ?? 0);
  const detenido = valor === 0;
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', justifyContent: 'center' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <span style={{ fontSize: big ? 56 : 30, fontWeight: 900, fontFamily: 'var(--font-mono)', color: detenido ? '#94a3b8' : 'var(--col-text-primary)' }}>
            {num2(valor, 0)}
          </span>
          <span style={{ fontSize: big ? 20 : 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            rpm
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: 10, border: `1px solid ${detenido ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.2)' }}` }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: detenido ? '#94a3b8' : '#22c55e', boxShadow: detenido ? 'none' : `0 0 12px #22c55e` }} />
          <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: detenido ? '#94a3b8' : '#22c55e' }}>
            {detenido ? 'SYSTEM STOPPED' : 'SYSTEM RUNNING'}
          </span>
        </div>
      </div>
    </Card>
  );
}

/* 4. Congelación WK — número + medidor de bloques secuenciales */
function CongelacionCard({ lectura, big }) {
  const valor = Number(lectura.valor ?? 0);
  const max = 100;
  const llenos = Math.round((valor / max) * 10);
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontSize: big ? 34 : 20, fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-text-primary)' }}>
              {num2(valor, 0)}
            </span>
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a3e635' }}>
              Congelación WK
            </span>
          </div>
          <span style={{ fontSize: big ? 26 : 16 }}>{'❄'}</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} style={{ flex: 1, height: big ? 16 : 10, borderRadius: 3, background: i < llenos ? '#a3e635' : 'rgba(255,255,255,0.08)', opacity: i < llenos ? 1 : 0.45 }} />
          ))}
        </div>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
          Rango 0–100 · {llenos * 10}% del rango
        </div>
      </div>
    </Card>
  );
}

/* 5 y 6. Temp. Calandra 1/2 Novo — velocímetro industrial 0–máx °C con aguja, zonas y tendencia */
function anguloPara(valor, min, max) {
  const p = Math.min(Math.max((valor - min) / (max - min), 0), 1);
  return 200 + p * 140;
}

function puntoEnCirculo(cx, cy, r, angulo) {
  const rad = (angulo * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

function ArcosZona({ min, max }) {
  const p1 = 0.375, p2 = 0.875;
  const a0 = anguloPara(min, min, max);
  const a1 = anguloPara(min + (max - min) * p1, min, max);
  const a2 = anguloPara(min + (max - min) * p2, min, max);
  const a3 = anguloPara(max, min, max);
  const arco = (ini, fin, color) => {
    const p = puntoEnCirculo(100, 100, 72, ini);
    const q = puntoEnCirculo(100, 100, 72, fin);
    const sweep = fin > ini ? 1 : 0;
    return (
      <path d={`M ${p.x} ${p.y} A 72 72 0 ${sweep} 1 ${q.x} ${q.y}`} fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" opacity={0.45} />
    );
  };
  return (
    <g>
      {arco(a0, a1, '#38bdf8')}
      {arco(a1, a2, '#22c55e')}
      {arco(a2, a3, '#ef4444')}
    </g>
  );
}

function TicksEscala({ min, max }) {
  const paso = (max - min) / 4;
  const cx = 100, cy = 100, rExt = 80, rInt = 66;
  const items = [];
  for (let v = min; v <= max + 0.001; v += paso) {
    const a = anguloPara(v, min, max);
    const p1 = puntoEnCirculo(cx, cy, rExt, a);
    const p2 = puntoEnCirculo(cx, cy, rInt, a);
    items.push(<line key={v} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="rgba(255,255,255,0.22)" strokeWidth={2} strokeLinecap="round" />);
    const pl = puntoEnCirculo(cx, cy, rInt - 16, a);
    items.push(<text key={`s${v}`} x={pl.x} y={pl.y} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight="900" fill="var(--col-text-secondary)" fontFamily="var(--font-mono)">{num2(v, 0)}</text>);
  }
  return <g>{items}</g>;
}

function TemperaturaCard({ lectura, variable, big }) {
  const ref = REF[variable] || { min: 0, max: 40 };
  const min = ref.min;
  const max = ref.max;
  const valor = Number(lectura.valor ?? 0);
  const pct = Math.min(Math.max((valor - min) / (max - min), 0), 1);
  const aguja = puntoEnCirculo(100, 100, 56, anguloPara(valor, min, max));
  const zona = pct < 0.375 ? '#38bdf8' : pct > 0.875 ? '#ef4444' : '#22c55e';
  const trend = pct < 0.35 ? { t: '↓', txt: 'DESCENDO', c: '#38bdf8' } : pct > 0.65 ? { t: '↑', txt: 'ASCENDO', c: '#ef4444' } : { t: '↔', txt: 'ESTABLE', c: '#a78bfa' };
  return (
    <Card big={big}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 130, height: 130 }}>
          <svg width="130" height="130" viewBox="0 0 200 200" style={{ display: 'block' }}>
            <ArcosZona min={min} max={max} />
            <TicksEscala min={min} max={max} />
            <line x1={100} y1={100} x2={aguja.x} y2={aguja.y} stroke="#ffffff" strokeWidth={3.5} strokeLinecap="round" />
            <circle cx={100} cy={100} r={6} fill="#ffffff" />
            <text x="100" y="142" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="26" fontWeight="900" fill={zona}>{num2(valor, 0)}</text>
            <text x="100" y="166" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--col-text-muted)" letterSpacing="0.06em" textTransform="uppercase">°C</text>
          </svg>
          <div style={{ position: 'absolute', bottom: -26, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6 }}>
            <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: trend.c }}>
              {trend.t} {trend.txt}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            {variable === 'cxnfcal1' ? 'Calandra 1 Novo' : variable === 'cxnfcal2' ? 'Calandra 2 Novo' : variable.replace(/_/g, ' ').toUpperCase()}
          </span>
          <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--col-text-muted)' }}>
            Rango {num2(min, 0)}–{num2(max, 0)} °C
          </span>
        </div>
      </div>
    </Card>
  );
}
