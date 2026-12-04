import React from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  Cog,
  Droplet,
  Gauge,
  Percent,
  Snowflake,
  Thermometer,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  getWidgetRuntimeMeta,
  getTelemetriaVariable,
  getZona,
  getZonaConfigurada,
  resolveWidgetValue,
  LAYOUTS_MANTENIMIENTO,
} from '../../data/widgetRegistry';
import { obtenerHistorial } from '../../data/telemetryHistory';

const num = (n, d = 0) => {
  if (typeof n === 'string' && n.trim() !== '' && !Number.isFinite(Number(n.replace(',', '.')))) return n;
  return Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
};

const clamp = (n, min = 0, max = 1) => Math.min(Math.max(Number(n) || 0, min), max);

const COLOR = {
  ok: 'var(--ind-ok)',
  warn: 'var(--ind-warn)',
  danger: 'var(--ind-danger)',
  idle: 'var(--ind-idle)',
  neutral: 'var(--ind-neutral)',
  accent: 'var(--ind-accent)',
};

const ICONOS = {
  activity: Activity,
  cog: Cog,
  droplet: Droplet,
  gauge: Gauge,
  percent: Percent,
  power: Zap,
  snowflake: Snowflake,
  thermometer: Thermometer,
  waves: Gauge,
  zap: Zap,
};

const ESTADOS = {
  ok: { label: 'NORMAL', color: COLOR.ok },
  warn: { label: 'ATENCIÓN', color: COLOR.warn },
  danger: { label: 'ALARMA', color: COLOR.danger },
  sin: { label: 'SIN SEÑAL', color: COLOR.idle },
  detenido: { label: 'DETENIDO', color: COLOR.idle },
  monitoreo: { label: 'MONITOREO', color: COLOR.neutral },
};

const REF = {
  morrocel_tension_l12: {
    min: 12000,
    max: 15600,
    unit: 'V',
    d: 0,
    zonas: [
      { hasta: 13524, nivel: 'danger' },
      { hasta: 14076, nivel: 'ok' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  morrocel_tension_l23: {
    min: 12000,
    max: 15600,
    unit: 'V',
    d: 0,
    zonas: [
      { hasta: 13524, nivel: 'danger' },
      { hasta: 14076, nivel: 'ok' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  morrocel_tension_l31: {
    min: 12000,
    max: 15600,
    unit: 'V',
    d: 0,
    zonas: [
      { hasta: 13524, nivel: 'danger' },
      { hasta: 14076, nivel: 'ok' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  curex_tension_ll: {
    min: 360,
    max: 400,
    unit: 'V',
    d: 1,
    zonas: [
      { hasta: 368.6, nivel: 'danger' },
      { hasta: 372.4, nivel: 'warn' },
      { hasta: 387.6, nivel: 'ok' },
      { hasta: 391.4, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  curex_tension_ln: {
    min: 205,
    max: 235,
    unit: 'V',
    d: 1,
    zonas: [
      { hasta: 213.4, nivel: 'danger' },
      { hasta: 215.6, nivel: 'warn' },
      { hasta: 224.4, nivel: 'ok' },
      { hasta: 226.6, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  morrocel_kva: {
    min: 0,
    max: 450,
    unit: 'kVA',
    d: 1,
    zonas: [
      { hasta: 350, nivel: 'ok' },
      { hasta: 400, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  curex_kva: {
    min: 0,
    max: 450,
    unit: 'kVA',
    d: 1,
    zonas: [
      { hasta: 350, nivel: 'ok' },
      { hasta: 400, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  evar_kva: {
    min: 0,
    max: 450,
    unit: 'kVA',
    d: 1,
    zonas: [
      { hasta: 350, nivel: 'ok' },
      { hasta: 400, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  curex_corriente: { min: 0, max: 300, unit: 'A', d: 1, zonas: [] },
  evar_volt: { min: 0, max: 520, unit: 'V', d: 1, zonas: [] },
  curex_frecuencia: {
    min: 55,
    max: 65,
    unit: 'Hz',
    d: 2,
    zonas: [
      { hasta: 58.8, nivel: 'danger' },
      { hasta: 61.2, nivel: 'ok' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  morrocel_factor_potencia: {
    min: 0,
    max: 1,
    unit: '',
    d: 3,
    zonas: [
      { hasta: 0.85, nivel: 'danger' },
      { hasta: 0.9, nivel: 'warn' },
      { hasta: Infinity, nivel: 'ok' },
    ],
  },
  curex_factor_potencia: {
    min: 0,
    max: 1,
    unit: '',
    d: 3,
    zonas: [
      { hasta: 0.85, nivel: 'danger' },
      { hasta: 0.9, nivel: 'warn' },
      { hasta: Infinity, nivel: 'ok' },
    ],
  },
  dse8620_rpm: {
    min: 0,
    max: 2000,
    unit: 'rpm',
    d: 0,
    zonas: [
      { hasta: 1, nivel: 'idle' },
      { hasta: 1746, nivel: 'danger' },
      { hasta: Infinity, nivel: 'ok' },
    ],
  },
  velocidad_rpm: {
    min: 0,
    max: 2000,
    unit: 'rpm',
    d: 0,
    zonas: [
      { hasta: 1, nivel: 'idle' },
      { hasta: 1746, nivel: 'danger' },
      { hasta: Infinity, nivel: 'ok' },
    ],
  },
  dse8620_temp: {
    min: 0,
    max: 120,
    unit: '°C',
    d: 1,
    zonas: [
      { hasta: 96, nivel: 'ok' },
      { hasta: 100, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  curex_temp_galpon: {
    min: 15,
    max: 32,
    unit: '°C',
    d: 1,
    zonas: [
      { hasta: 20, nivel: 'danger' },
      { hasta: 26, nivel: 'ok' },
      { hasta: 28, nivel: 'warn' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  temp_agua_helada: {
    min: 0,
    max: 100,
    unit: '°C',
    d: 1,
    zonas: [
      { hasta: 80, nivel: 'ok' },
      { hasta: Infinity, nivel: 'danger' },
    ],
  },
  temp_refrigerante: { min: 0, max: 100, unit: '°C', d: 1, zonas: [] },
  cxnfcal1: { min: 0, max: 40, unit: '°C', d: 1, zonas: [] },
  cxnfcal2: { min: 0, max: 40, unit: '°C', d: 1, zonas: [] },
  cxnfgwk: { min: 0, max: 100, unit: '', d: 0, zonas: [] },
  tap_nivel: { min: 0, max: 100, unit: '', d: 0, zonas: [] },
};

function refDe(meta) {
  return REF[meta.variable] || { min: 0, max: 100, unit: meta.unidad || '', d: meta.decimales ?? 0, zonas: [] };
}

function escalaDe(meta, cfg = {}) {
  const base = refDe(meta);
  const normal = cfg.umbrales?.normal;
  const min = normal?.min === '' || normal?.min === null || normal?.min === undefined ? null : Number(normal.min);
  const max = normal?.max === '' || normal?.max === null || normal?.max === undefined ? null : Number(normal.max);
  return {
    ...base,
    min: Number.isFinite(min) ? min : base.min,
    max: Number.isFinite(max) ? max : base.max,
    unit: meta.unidad ?? base.unit,
    d: meta.decimales ?? base.d,
  };
}

function nivelPara(valor, zonas) {
  for (const z of zonas || []) {
    if (valor <= z.hasta) return z.nivel;
  }
  return 'monitoreo';
}

function esValorTexto(valor) {
  return typeof valor === 'string' && valor.trim() !== '' && !Number.isFinite(Number(valor.replace(',', '.')));
}

function estadoDe(bundle, meta, lectura, cfg = {}) {
  if (!lectura || lectura.valor === null || lectura.valor === undefined) return 'sin';
  const valor = Number(lectura.valor);
  if (!Number.isFinite(valor)) return 'sin';
  if (/factor_potencia/.test(meta.variable)) {
    if (valor >= 0.9) return 'ok';
    if (valor >= 0.85) return 'warn';
    return 'danger';
  }
  if (/rpm/.test(meta.variable) && valor <= 1) return 'detenido';
  const zona = getZonaConfigurada(bundle, meta.variable, cfg.umbrales) || getZona(bundle, meta.variable);
  if (zona?.nivel) {
    if (zona.nivel === 'peligro') return 'danger';
    if (zona.nivel === 'aviso') return 'warn';
    return zona.nivel;
  }
  const escala = refDe(meta);
  if (escala.zonas?.length) return nivelPara(valor, escala.zonas);
  return 'monitoreo';
}

const TIPO_A_KIND = {
  kpi: 'readout',
  big: 'readout',
  card: 'readout',
  'big-number': 'readout',
  barra: 'rail',
  semaforo: 'semaforo',
  contador: 'contador',
  rail: 'rail',
  arc: 'arc',
  gauge: 'arc',
  segments: 'segments',
  tank: 'tank',
  ratio: 'ratio',
  donut: 'ratio',
  line: 'line',
  readout: 'readout',
  count: 'count',
  table: 'table',
  lista: 'table',
  ranking: 'ranking',
  serie: 'serie',
};

function spanDe(size) {
  const match = /^(\d+)x(\d+)$/i.exec(String(size || '').trim());
  if (!match) return null;
  return {
    gridColumn: `span ${Math.max(1, Number(match[1]))}`,
    gridRow: `span ${Math.max(1, Number(match[2]))}`,
  };
}

function kindDe(meta, cfg = {}) {
  if (cfg.tipo && cfg.tipo !== 'auto' && TIPO_A_KIND[cfg.tipo]) return TIPO_A_KIND[cfg.tipo];
  if (cfg.formato && TIPO_A_KIND[cfg.formato]) return TIPO_A_KIND[cfg.formato];
  if (meta.tipo === 'lista') return 'table';
  if (meta.tipo === 'ranking') return 'ranking';
  if (meta.tipo === 'ratio') return 'ratio';
  if (meta.tipo === 'serie') return 'serie';
  const v = meta.variable || '';
  if (/tension|volt/.test(v)) return 'rail';
  if (/kva/.test(v)) return 'arc';
  if (/corriente/.test(v)) return 'segments';
  if (/factor_potencia/.test(v)) return 'ratio';
  if (/frecuencia/.test(v)) return 'line';
  if (/rpm/.test(v)) return 'arc';
  if (/temp|nivel|congelacion|cxnfgwk|cxnfcal/.test(v)) return 'tank';
  return 'readout';
}

function segmentos(escala) {
  const span = Math.max(escala.max - escala.min, 0.000001);
  const zonas = escala.zonas?.length ? escala.zonas : [{ hasta: Infinity, nivel: 'neutral' }];
  const out = [];
  let prev = escala.min;
  for (const z of zonas) {
    const hasta = Math.min(z.hasta === Infinity ? escala.max : z.hasta, escala.max);
    if (hasta <= prev) continue;
    out.push({ nivel: z.nivel, w: ((hasta - prev) / span) * 100 });
    prev = hasta;
    if (prev >= escala.max) break;
  }
  if (prev < escala.max) out.push({ nivel: 'neutral', w: ((escala.max - prev) / span) * 100 });
  return out;
}

function iconoDe(meta, size = 14) {
  const props = { size, strokeWidth: 2.2 };
  const Icono = ICONOS[meta.icono];
  if (Icono) return <Icono {...props} />;
  if (/rpm/.test(meta.variable || '')) return <Cog {...props} />;
  if (/factor_potencia/.test(meta.variable || '')) return <Percent {...props} />;
  if (/frecuencia/.test(meta.variable || '')) return <Activity {...props} />;
  if (/kva/.test(meta.variable || '')) return <Zap {...props} />;
  if (/corriente/.test(meta.variable || '')) return <Gauge {...props} />;
  if (/nivel/.test(meta.variable || '')) return <Droplet {...props} />;
  if (/congelacion|cxnfgwk/.test(meta.variable || '')) return <Snowflake {...props} />;
  if (/temp/.test(meta.variable || '')) return <Thermometer {...props} />;
  return <Activity {...props} />;
}

function IndPanel({ title, code, estado, hero, children }) {
  const alarm = estado === 'danger';
  return (
    <div className={`ind-panel${hero ? ' ind-panel--hero' : ''}${alarm ? ' ind-panel--alarm' : ''}`}>
      <span className="ind-screw ind-screw--tl" />
      <span className="ind-screw ind-screw--tr" />
      <span className="ind-screw ind-screw--bl" />
      <span className="ind-screw ind-screw--br" />
      <div className="ind-panel__bar">
        <span className="ind-panel__title" title={title}>
          {title}
        </span>
        {code ? <span className="ind-panel__code">{code}</span> : null}
        <span className={`ind-state ind-state--${estado}`}>
          <i />
          {ESTADOS[estado]?.label || 'MONITOREO'}
        </span>
      </div>
      <div className="ind-panel__body">{children}</div>
    </div>
  );
}

function IndRail({ meta, lectura, escala, estado, hero, tall }) {
  const valor = Number(lectura.valor);
  const pct = clamp((valor - escala.min) / (escala.max - escala.min));
  const bands = segmentos(escala);

  if (tall) {
    return (
      <div className="ind-rail ind-rail--vertical">
        <div className="ind-value-row">
          <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
          <span className="ind-unit">{escala.unit}</span>
          <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
        </div>
        <div className="ind-rail__vwrap">
          <div className="ind-rail__vtrack">
            {[...bands].reverse().map((b, i) => (
              <span key={i} className="ind-rail__vband" style={{ height: `${b.w}%`, background: COLOR[b.nivel] }} />
            ))}
            <span className="ind-rail__vmarker" style={{ bottom: `${pct * 100}%` }} />
          </div>
          <div className="ind-rail__vscale">
            <span>{num(escala.max, 0)}</span>
            <span>{num((escala.min + escala.max) / 2, 0)}</span>
            <span>{num(escala.min, 0)}</span>
          </div>
        </div>
        <div className="ind-note">LÍNEA DE PLANTA · {ESTADOS[estado]?.label}</div>
      </div>
    );
  }

  return (
    <div className="ind-rail">
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
        <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
      </div>
      <div className="ind-rail__track">
        {bands.map((b, i) => (
          <span key={i} className="ind-rail__band" style={{ width: `${b.w}%`, background: COLOR[b.nivel] }} />
        ))}
        <span className="ind-rail__marker" style={{ left: `${pct * 100}%` }} />
      </div>
      <div className="ind-rail__scale">
        <span>{num(escala.min, 0)}</span>
        <span>{num((escala.min + escala.max) / 2, 0)}</span>
        <span>{num(escala.max, 0)}</span>
      </div>
      <div className="ind-note">LÍNEA DE PLANTA · {ESTADOS[estado]?.label}</div>
    </div>
  );
}

function IndSegments({ meta, lectura, escala, estado, hero, tall }) {
  const valor = Number(lectura.valor);
  const pct = clamp((valor - escala.min) / (escala.max - escala.min));
  const total = 22;
  const activas = Math.round(pct * total);
  const color = ESTADOS[estado]?.color || COLOR.accent;

  if (tall) {
    return (
      <div className="ind-segments ind-segments--vertical">
        <div className="ind-value-row">
          <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
          <span className="ind-unit">{escala.unit}</span>
          <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
        </div>
        <div className="ind-segments__vcells">
          {Array.from({ length: total }).map((_, i) => (
            <span
              key={i}
              className={i >= total - activas ? 'is-on' : ''}
              style={i >= total - activas ? { background: color, boxShadow: `0 0 6px ${color}` } : undefined}
            />
          ))}
        </div>
        <div className="ind-rail__vscale ind-rail__vscale--inline">
          <span>{num(escala.max, 0)}</span>
          <span>{num(escala.min, 0)}</span>
        </div>
        <div className="ind-note">CORRIENTE DE LÍNEA · {ESTADOS[estado]?.label}</div>
      </div>
    );
  }

  return (
    <div className="ind-segments">
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
        <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
      </div>
      <div className="ind-segments__cells">
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={i < activas ? 'is-on' : ''}
            style={i < activas ? { background: color, boxShadow: `0 0 6px ${color}` } : undefined}
          />
        ))}
      </div>
      <div className="ind-rail__scale">
        <span>{num(escala.min, 0)}</span>
        <span>{num(escala.max, 0)}</span>
      </div>
      <div className="ind-note">CORRIENTE DE LÍNEA · {ESTADOS[estado]?.label}</div>
    </div>
  );
}

const polar = (t, r = 82, cx = 100, cy = 100) => {
  const a = Math.PI + t * Math.PI;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

function arcPath(t0, t1) {
  const [x0, y0] = polar(t0);
  const [x1, y1] = polar(t1);
  const large = t1 - t0 > 1 ? 1 : 0;
  return `M ${x0} ${y0} A 82 82 0 ${large} 1 ${x1} ${y1}`;
}

function IndArc({ meta, lectura, escala, hero }) {
  const valor = Number(lectura.valor);
  const t = clamp((valor - escala.min) / (escala.max - escala.min));
  const bands = segmentos(escala);
  const acumulado = bands.reduce((acc, b) => [...acc, (acc[acc.length - 1] || 0) + b.w], []);
  const arcs = bands.map((b, i) => {
    const t0 = (i === 0 ? 0 : acumulado[i - 1]) / 100;
    const t1 = acumulado[i] / 100;
    return { d: arcPath(t0, t1), color: COLOR[b.nivel], key: i };
  });
  const [nx, ny] = polar(t, 58);
  return (
    <div className="ind-arc">
      {escala.unit ? <span className="ind-arc__unit">{escala.unit}</span> : null}
      <svg viewBox="0 0 200 112" className="ind-arc__svg" aria-hidden="true">
        <path d="M18 100 A82 82 0 0 1 182 100" fill="none" stroke="var(--ind-line)" strokeWidth="15" strokeLinecap="round" />
        {arcs.map((a) => (
          <path key={a.key} d={a.d} fill="none" stroke={a.color} strokeWidth="15" strokeLinecap="butt" />
        ))}
        {Array.from({ length: 11 }).map((_, i) => {
          const tt = i / 10;
          const [x1, y1] = polar(tt, 74);
          const [x2, y2] = polar(tt, 82);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ind-text)" strokeWidth="1.5" opacity="0.65" />;
        })}
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="var(--ind-text)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="100" cy="100" r="7" fill="var(--ind-accent)" stroke="var(--ind-bg)" strokeWidth="2" />
        <text x="100" y="90" textAnchor="middle" className="ind-arc__num">
          {num(valor, escala.d)}
        </text>
      </svg>
      <div className="ind-arc__foot">
        <span>{num(escala.min, 0)}</span>
        <span className="ind-arc__icon">{iconoDe(meta, hero ? 20 : 14)}</span>
        <span>{num(escala.max, 0)}</span>
      </div>
    </div>
  );
}

function IndTank({ meta, lectura, escala, estado, hero }) {
  const valor = Number(lectura.valor);
  const pct = clamp((valor - escala.min) / (escala.max - escala.min));
  const color = ESTADOS[estado]?.color || COLOR.accent;
  return (
    <div className="ind-tank">
      <div className="ind-tank__shell">
        <div className="ind-tank__bands">
          {segmentos(escala).map((b, i) => (
            <span key={i} style={{ height: `${b.w}%`, background: COLOR[b.nivel] }} />
          ))}
        </div>
        <div className="ind-tank__liquid" style={{ height: `${pct * 100}%`, background: `linear-gradient(180deg, ${color}, ${color}44)` }} />
        <div className="ind-tank__grid" />
        <div className="ind-tank__readout">
          <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
          <span className="ind-unit">{escala.unit}</span>
        </div>
      </div>
      <div className="ind-tank__scale">
        <span>{num(escala.max, 0)}</span>
        <span>{iconoDe(meta, hero ? 18 : 13)}</span>
        <span>{num(escala.min, 0)}</span>
      </div>
    </div>
  );
}

function IndRatio({ meta, lectura, escala, estado, hero }) {
  const valor = Number(lectura.valor);
  const pct = clamp((valor - escala.min) / (escala.max - escala.min));
  const color = ESTADOS[estado]?.color || COLOR.accent;
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="ind-ratio">
      <svg viewBox="0 0 120 120" className="ind-ratio__svg" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--ind-line)" strokeWidth="12" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform="rotate(-90 60 60)"
        />
        <line x1="60" y1="10" x2="60" y2="20" stroke="var(--ind-text)" strokeWidth="2" />
        <text x="60" y="56" textAnchor="middle" className="ind-ratio__num">
          {num(valor, escala.d)}
        </text>
        <text x="60" y="76" textAnchor="middle" className="ind-ratio__unit">
          cos φ
        </text>
      </svg>
      <div className="ind-ratio__foot">
        <span>0.00</span>
        <span className="ind-ratio__icon">{iconoDe(meta, hero ? 20 : 14)}</span>
        <span>1.00</span>
      </div>
      <div className="ind-note">META ≥ 0.90 · {ESTADOS[estado]?.label}</div>
    </div>
  );
}

function IndLine({ meta, lectura, escala, estado, hero }) {
  const valor = Number(lectura.valor);
  const serie = obtenerHistorial(meta.variable);
  const puntos = serie.length ? serie.slice(-32) : [valor];
  const n = Math.max(puntos.length - 1, 1);
  const yDe = (v) => 38 - clamp((v - escala.min) / (escala.max - escala.min)) * 32;
  const pts = puntos.map((v, i) => `${(i / n) * 100},${yDe(v)}`).join(' ');
  const color = ESTADOS[estado]?.color || COLOR.accent;
  return (
    <div className="ind-line">
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
        <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
      </div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="ind-line__svg" aria-hidden="true">
        <rect x="0" y={yDe(escala.zonas?.find((z) => z.nivel === 'ok')?.hasta ?? escala.max)} width="100" height={Math.max(yDe(escala.min) - yDe(escala.zonas?.find((z) => z.nivel === 'ok')?.hasta ?? escala.max), 0)} fill="var(--ind-ok)" opacity="0.14" />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        <line x1="0" y1={yDe(valor)} x2="100" y2={yDe(valor)} stroke={color} strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" opacity="0.6" />
      </svg>
      <div className="ind-rail__scale">
        <span>{num(escala.min, 0)}</span>
        <span>{num(escala.max, 0)}</span>
      </div>
      <div className="ind-note">FRECUENCIA · {ESTADOS[estado]?.label}</div>
    </div>
  );
}

function IndReadout({ meta, lectura, escala, estado, hero }) {
  return (
    <div className="ind-readout">
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(lectura.valor, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
        <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
      </div>
      <div className="ind-readout__bar">
        <span style={{ width: `${clamp((Number(lectura.valor) - escala.min) / (escala.max - escala.min)) * 100}%`, background: ESTADOS[estado]?.color || COLOR.accent }} />
      </div>
      <div className="ind-note">ÚLTIMA LECTURA · {ESTADOS[estado]?.label}</div>
    </div>
  );
}

function IndSemaforo({ meta, lectura, escala, estado, hero }) {
  const valor = Number(lectura.valor);
  const lamparas = [
    { key: 'ok', label: 'NORMAL', color: COLOR.ok },
    { key: 'warn', label: 'ATENCIÓN', color: COLOR.warn },
    { key: 'danger', label: 'ALARMA', color: COLOR.danger },
  ];
  return (
    <div className="ind-semaforo">
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(valor, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
        <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
      </div>
      <div className="ind-semaforo__lamps">
        {lamparas.map((l) => (
          <span
            key={l.key}
            className={`ind-semaforo__lamp${estado === l.key ? ' is-on' : ''}`}
            style={{ '--lamp-color': l.color }}
            title={l.label}
          >
            <i />
            <em>{l.label}</em>
          </span>
        ))}
      </div>
      <div className="ind-note">ESTADO · {ESTADOS[estado]?.label || 'MONITOREO'}</div>
    </div>
  );
}

function IndContador({ meta, lectura, escala, estado, hero, cfg }) {
  const valor = Number(lectura.valor);
  const objetivo = cfg.meta === null || cfg.meta === undefined || cfg.meta === '' ? null : Number(cfg.meta);
  const valido = Number.isFinite(objetivo) && objetivo !== 0;
  const restante = valido ? objetivo - valor : valor;
  const pct = valido ? clamp(valor / objetivo) : null;
  const color = ESTADOS[estado]?.color || COLOR.accent;
  return (
    <div className="ind-contador">
      <div className="ind-contador__label">
        {iconoDe(meta, hero ? 20 : 14)}
        {valido ? 'RESTANTE PARA META' : 'ACUMULADO'}
      </div>
      <div className="ind-value-row">
        <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(restante, escala.d)}</span>
        <span className="ind-unit">{escala.unit}</span>
      </div>
      {valido ? (
        <div className="ind-contador__track">
          <span style={{ width: `${pct * 100}%`, background: color }} />
        </div>
      ) : null}
      <div className="ind-note">
        {valido ? `META ${num(objetivo, escala.d)} · ${ESTADOS[estado]?.label}` : `TOTAL · ${ESTADOS[estado]?.label}`}
      </div>
    </div>
  );
}

function IndTable({ value }) {
  const rows = Array.isArray(value) ? value.slice(0, 6) : [];
  return (
    <div className="ind-table">
      <div className="ind-table__head">
        <span>CÓDIGO</span>
        <span>EQUIPO</span>
        <span>PRIORIDAD</span>
        <span>ESTADO</span>
      </div>
      {rows.length === 0 ? (
        <div className="ind-empty">SIN REGISTROS</div>
      ) : (
        rows.map((r, i) => (
          <div key={i} className="ind-table__row">
            <span className="mono">{r.codigo_ot || '—'}</span>
            <span>{r.equipo || '—'}</span>
            <span>{String(r.prioridad || '—').toUpperCase()}</span>
            <span>{String(r.estado || '—').replace('_', ' ').toUpperCase()}</span>
          </div>
        ))
      )}
    </div>
  );
}

function IndRanking({ value, unidad }) {
  const rows = Array.isArray(value) ? value.slice(0, 6) : [];
  const max = Math.max(...rows.map((r) => Number(r.total) || 0), 1);
  return (
    <div className="ind-ranking">
      {rows.length === 0 ? (
        <div className="ind-empty">SIN REGISTROS</div>
      ) : (
        rows.map((r, i) => (
          <div key={i} className="ind-ranking__row">
            <span className="ind-ranking__pos">{String(i + 1).padStart(2, '0')}</span>
            <span className="ind-ranking__name">{r.equipo || '—'}</span>
            <span className="ind-ranking__track">
              <i style={{ width: `${((Number(r.total) || 0) / max) * 100}%` }} />
            </span>
            <span className="ind-ranking__total">
              {num(r.total, 0)}
              {unidad ? <em>{unidad}</em> : null}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

function IndSerie({ value }) {
  const rows = Array.isArray(value) ? value.slice(-30) : [];
  const max = Math.max(...rows.map((r) => Number(r.total) || 0), 1);
  const n = Math.max(rows.length - 1, 1);
  const pts = rows.map((r, i) => `${(i / n) * 100},${38 - ((Number(r.total) || 0) / max) * 32}`).join(' ');
  return (
    <div className="ind-line">
      <div className="ind-value-row">
        <span className="ind-value">{rows.length ? num(rows[rows.length - 1]?.total, 0) : '0'}</span>
        <span className="ind-unit">OT</span>
      </div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="ind-line__svg" aria-hidden="true">
        <polyline points={pts || '0,38 100,38'} fill="none" stroke="var(--ind-accent)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="ind-note">ÚLTIMOS 30 DÍAS</div>
    </div>
  );
}

function IndCount({ value, unidad }) {
  return (
    <div className="ind-count">
      <span className="ind-value ind-value--hero">{num(value, 0)}</span>
      {unidad ? <span className="ind-unit">{unidad}</span> : null}
    </div>
  );
}

function IndWidget({ widget, bundle, index }) {
  const baseMeta = getWidgetRuntimeMeta(widget);
  const hero = index === 0;
  if (!baseMeta) return null;

  const meta = {
    ...baseMeta,
    label: widget.label || baseMeta.label,
    unidad: widget.unidad ?? baseMeta.unidad,
    icono: widget.icono || baseMeta.icono,
  };
  const cfg = widget;

  if (baseMeta.telemetria) {
    const lectura = getTelemetriaVariable(bundle, widget.key);

    if (esValorTexto(lectura?.valor)) {
      return (
        <IndPanel title={meta.label} code={null} estado="monitoreo" hero={hero}>
          <div className="ind-readout">
            <div className="ind-value-row">
              <span className={`ind-value${hero ? ' ind-value--hero' : ''}`}>{num(lectura.valor, 0)}</span>
              {meta.unidad ? <span className="ind-unit">{meta.unidad}</span> : null}
              <span className="ind-value-row__icon">{iconoDe(meta, hero ? 22 : 15)}</span>
            </div>
            <div className="ind-note">VALOR DE TEXTO · MONITOREO</div>
          </div>
        </IndPanel>
      );
    }

    const estado = estadoDe(bundle, meta, lectura, cfg);
    const escala = escalaDe(meta, cfg);
    const kind = kindDe(meta, cfg);

    if (estado === 'sin') {
      return (
        <IndPanel title={meta.label} code={null} estado="sin" hero={hero}>
          <div className="ind-empty ind-empty--tall">
            <WifiOff size={hero ? 28 : 18} />
            <span>SIN SEÑAL</span>
          </div>
        </IndPanel>
      );
    }

    const props = { meta, lectura, escala, estado, hero, tall: index === 1, cfg };
    let body = <IndReadout {...props} />;
    if (kind === 'rail') body = <IndRail {...props} />;
    else if (kind === 'arc') body = <IndArc {...props} />;
    else if (kind === 'segments') body = <IndSegments {...props} />;
    else if (kind === 'tank') body = <IndTank {...props} />;
    else if (kind === 'ratio') body = <IndRatio {...props} />;
    else if (kind === 'line') body = <IndLine {...props} />;
    else if (kind === 'semaforo') body = <IndSemaforo {...props} />;
    else if (kind === 'contador') body = <IndContador {...props} />;

    return (
      <IndPanel title={meta.label} code={null} estado={estado} hero={hero}>
        {body}
      </IndPanel>
    );
  }

  const value = resolveWidgetValue(bundle, widget.key);
  const kind = kindDe(meta, cfg);
  let body = <IndCount value={value} unidad={meta.unidad} />;
  if (kind === 'table') body = <IndTable value={value} />;
  else if (kind === 'ranking') body = <IndRanking value={value} unidad={meta.unidad} />;
  else if (kind === 'serie') body = <IndSerie value={value} />;
  else if (kind === 'ratio') body = <IndCount value={value?.pct_preventivo} unidad="%" />;

  return (
    <IndPanel title={meta.label} code={null} estado="monitoreo" hero={hero}>
      {body}
    </IndPanel>
  );
}

export default function SlideIndustrialScreen({ data, screen, isLoading }) {
  const base = screen || {};
  const safe = {
    ...base,
    label: base.label || 'PANTALLA',
    layout: LAYOUTS_MANTENIMIENTO[base.layout] ? base.layout : 'industrial',
    theme: base.theme || 'industrial',
    code: base.code,
    widgets: Array.isArray(base.widgets) ? base.widgets.filter((w) => w && w.visible !== false) : [],
  };
  const widgets = safe.widgets || [];
  const actualizado = data?.telemetria?.actualizado;
  const [ahora, setAhora] = React.useState(null);
  React.useEffect(() => {
    const tick = () => setAhora(Date.now());
    tick();
    const id = window.setInterval(tick, 5000);
    return () => window.clearInterval(id);
  }, [actualizado]);
  const hace = actualizado && ahora ? Math.max(0, Math.round((ahora - new Date(actualizado).getTime()) / 1000)) : null;
  const sinSenal = !isLoading && hace !== null && hace > 120;
  const reloj = ahora
    ? new Intl.DateTimeFormat('es-VE', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ahora))
    : '--:--';
  const fecha = ahora
    ? new Intl.DateTimeFormat('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
      .format(new Date(ahora))
      .toUpperCase()
      .replace('.', '')
    : '';
  const estadoGlobal = isLoading || sinSenal ? 'sin' : 'ok';
  const gridClass = ['ind-grid'];
  if (widgets.length === 4) gridClass.push('ind-grid--four');
  if (widgets.length === 5) gridClass.push('ind-grid--five');
  if (widgets.length >= 7) gridClass.push('ind-grid--dense');

  return (
    <section className="ind-screen">
      <header className="ind-head">
        <div className="ind-head__brand">

          <h2 className="ind-title">{safe.label}</h2>
          <span className="ind-sub">{safe.code ? `${safe.code} · ` : ''}MONITOREO DE VARIABLES MQTT</span>
        </div>
        <div className="ind-head__meta">
          {data?._demo ? <span className="ind-badge">SIMULACIÓN</span> : null}
          <span className={`ind-led ind-led--${estadoGlobal}`} />
          <span className="ind-clock">{reloj}</span>
          <span className="ind-date">{fecha}</span>
        </div>
      </header>

      <div className="ind-stripes" />

      {isLoading ? (
        <div className="ind-loading">
          <Activity size={20} />
          <span>CARGANDO TELEMETRÍA...</span>
        </div>
      ) : widgets.length === 0 ? (
        <div className="ind-empty ind-empty--tall">
          <AlertTriangle size={24} />
          <span>PANTALLA SIN WIDGETS CONFIGURADOS</span>
        </div>
      ) : (
        <div className={gridClass.join(' ')}>
          {widgets.map((w, i) => {
            const span = spanDe(w.size);
            const anim = w.animacion && w.animacion !== 'auto' ? ` ind-anim--${w.animacion}` : '';
            return (
              <div
                key={`${w.key}-${i}`}
                className={`ind-slot ind-slot-${i}${anim}`}
                style={span || undefined}
              >
                <IndWidget widget={w} bundle={data} index={i} />
              </div>
            );
          })}
        </div>
      )}

      <footer className="ind-foot">
        <span className="ind-foot__item">
          {sinSenal ? <WifiOff size={12} /> : <Wifi size={12} />}
          {sinSenal ? 'ENLACE INTERMITENTE' : 'ENLACE MQTT ESTABLE'}
        </span>
        <span className="ind-foot__item">EMPRESA 3 · MANTENIMIENTO</span>
        <span className="ind-foot__item">
          <Clock size={12} />
          {actualizado ? `ACT. ${hace}s` : 'SIN TELEMETRÍA'}
        </span>
        <span className="ind-foot__legend">
          <i className="dot dot--ok" />NORMAL
          <i className="dot dot--warn" />ATENCIÓN
          <i className="dot dot--danger" />ALARMA
        </span>
      </footer>
    </section>
  );
}
