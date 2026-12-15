import React from 'react';
import { Gauge } from 'lucide-react';

const fmt = (n, d = 1) => Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

export default function SlideMorrocelVelocidad({ data, velocity, maquina }) {
  const monthly = data?.velocidad ?? {};
  const daily = velocity ?? {};

  const hasDaily = Number(daily.real) > 0;
  const val = hasDaily ? Number(daily.real) : Number(monthly.real ?? 0);
  const teorica = hasDaily ? Number(daily.teorica ?? monthly.teorica ?? 0) : Number(monthly.teorica ?? 0);
  const totalMetros = Number(monthly.total_metros ?? daily.total_metros ?? 0);
  const totalKg = Number(monthly.total_kg ?? daily.total_kg ?? 0);
  const trabajos = Number(monthly.trabajos ?? daily.trabajos ?? 0);

  const maxScale = Math.max(100, Math.ceil((Math.max(val, teorica) * 1.35) / 10) * 10);
  const clampedVal = Math.min(Math.max(val, 0), maxScale);
  const angle = -90 + (clampedVal / maxScale) * 180;

  const pct = teorica > 0 ? (val / teorica) * 100 : 0;
  let badgeBg = 'rgba(239, 68, 68, 0.15)';
  let badgeColor = '#ef4444';
  let badgeBorder = '1px solid rgba(239, 68, 68, 0.3)';
  let badgeText = 'BAJO OBJETIVO';
  if (pct >= 95) {
    badgeBg = 'rgba(16, 185, 129, 0.15)';
    badgeColor = '#10b981';
    badgeBorder = '1px solid rgba(16, 185, 129, 0.3)';
    badgeText = 'SISTEMA EFICIENTE';
  } else if (pct >= 75) {
    badgeBg = 'var(--col-brand-dim)';
    badgeColor = 'var(--col-brand)';
    badgeBorder = '1px solid var(--col-brand-glow)';
    badgeText = 'NIVEL ACEPTABLE';
  }

  return (
    <section style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px 24px', boxSizing: 'border-box' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', width: '100%' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--col-surface-md)', borderRadius: 24, padding: '24px 32px', boxShadow: 'var(--shadow-glass)', border: '1px solid var(--col-border-lg)', overflow: 'hidden' }}>
          <header style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '10px', background: 'var(--col-brand-dim)', border: '1px solid var(--col-brand-glow)' }}>
              <Gauge size={22} strokeWidth={2.5} color="var(--col-brand)" />
            </div>
            <div>
              <p style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', margin: 0 }}>
                MONITOR DE RENDIMIENTO
              </p>
              <h2 style={{ fontSize: '18px', margin: 0, color: 'var(--col-text-primary)', fontWeight: 800, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Velocidad Real
              </h2>
            </div>
          </header>

          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '40px', alignItems: 'center', minHeight: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative', width: '100%' }}>
              <svg viewBox="0 0 200 120" style={{ width: '100%', maxHeight: '200px', overflow: 'visible' }}>
                <defs>
                  <linearGradient id="morrocelGaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="42%" stopColor="#ef4444" />
                    <stop offset="48%" stopColor="var(--col-brand)" />
                    <stop offset="67%" stopColor="var(--col-brand)" />
                    <stop offset="73%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                  <filter id="morrocelNeedleGlow">
                    <feGaussianBlur stdDeviation="1.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="var(--col-gauge-track)" strokeWidth="12" strokeLinecap="round" />
                {(() => {
                  const ARC_LENGTH = 80 * Math.PI;
                  const activeLen = ARC_LENGTH * (clampedVal / maxScale);
                  return (
                    <path
                      d="M 20 100 A 80 80 0 0 1 180 100"
                      fill="none"
                      stroke="url(#morrocelGaugeGradient)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={`${activeLen} ${ARC_LENGTH}`}
                      style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                    />
                  );
                })()}

                {teorica > 0 && teorica <= maxScale && (
                  <g transform={`translate(100px, 100px) rotate(${-90 + (teorica / maxScale) * 180}deg)`}>
                    <line x1="-2" y1="-62" x2="2" y2="-62" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                )}

                <g style={{ transform: `translate(100px, 100px) rotate(${angle}deg)`, transition: 'transform 1.2s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                  <polygon points="-2.5,-6 -1.5,-75 1.5,-75 2.5,-6" fill="var(--col-brand)" filter="url(#morrocelNeedleGlow)" />
                  <circle cx="0" cy="0" r="5" fill="var(--col-brand)" />
                  <circle cx="0" cy="0" r="2" fill="var(--col-surface-md)" />
                </g>

                <text x="20" y="118" fill="var(--col-text-muted)" fontSize="8" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="800">0</text>
                <text x="100" y="12" fill="var(--col-text-muted)" fontSize="8" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="800">{Math.round(maxScale / 2)}</text>
                <text x="180" y="118" fill="var(--col-text-muted)" fontSize="8" fontFamily="var(--font-mono)" textAnchor="middle" fontWeight="800">{maxScale}</text>
              </svg>

              <div style={{ marginTop: '-24px', display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 10 }}>
                <span className="stat-number" style={{ fontSize: '56px', fontWeight: 900, color: 'var(--col-text-primary)', lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {fmt(val)}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--col-text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '4px' }}>m/min</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', justifyContent: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  MÁQUINA / LÍNEA
                </span>
                <h2 style={{ fontSize: '28px', fontWeight: 900, color: 'var(--col-text-primary)', margin: 0, letterSpacing: '0.01em', textTransform: 'uppercase' }}>
                  {maquina}
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  VELOCIDAD TEÓRICA
                </span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span className="stat-number" style={{ fontSize: '36px', fontWeight: 900, color: 'var(--col-text-primary)', lineHeight: 1 }}>
                    {fmt(teorica)}
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--col-text-muted)' }}>m/min</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  DESEMPEÑO GENERAL
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '11px', fontWeight: 900, letterSpacing: '0.06em', background: badgeBg, color: badgeColor, border: badgeBorder, textTransform: 'uppercase' }}>
                    {badgeText}
                  </div>
                  <span className="stat-number" style={{ fontSize: '24px', fontWeight: 900, color: 'var(--col-text-primary)' }}>
                    {fmt(pct, 0)}%
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', background: 'var(--col-surface-lg)', borderRadius: 12, padding: '10px 14px', border: '1px solid var(--col-border-lg)' }}>
                  <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>METROS</span>
                  <span className="stat-number" style={{ fontSize: '22px', fontWeight: 900, color: 'var(--col-text-primary)' }}>{fmt(totalMetros, 0)} m</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', background: 'var(--col-surface-lg)', borderRadius: 12, padding: '10px 14px', border: '1px solid var(--col-border-lg)' }}>
                  <span style={{ fontSize: '9px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>KILOGRAMOS</span>
                  <span className="stat-number" style={{ fontSize: '22px', fontWeight: 900, color: 'var(--col-text-primary)' }}>{fmt(totalKg, 0)} kg</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
