import React from 'react';
import { AlertTriangle, CheckCircle2, MinusCircle } from 'lucide-react';

const fmt = (n, d = 1) => Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function buildMetas(metasParada, maquinaId) {
  if (!metasParada) return [];
  const procesos = maquinaId && Number(maquinaId) <= 2 ? ['LAMINACION'] : Number(maquinaId) ? ['CORTE'] : ['LAMINACION', 'CORTE'];
  const list = [];
  procesos.forEach((p) => {
    (metasParada[p] || []).forEach((m) => {
      list.push({ motivo: m.motivo, meta: Number(m.meta_horas) });
    });
  });
  return list;
}

export default function SlideMorrocelParadas({ data, maquina, maquina_id }) {
  const paradas = data?.paradas ?? [];
  const metas = buildMetas(data?.metas_parada, maquina_id);

  const actualByMotivo = {};
  paradas.forEach((p) => { actualByMotivo[p.motivo] = Number(p.total_horas ?? 0); });

  const rows = metas.map((m) => ({
    motivo: m.motivo,
    meta: m.meta,
    actual: actualByMotivo[m.motivo] ?? 0,
  }));

  Object.entries(actualByMotivo).forEach(([motivo, horas]) => {
    if (!metas.some((m) => m.motivo === motivo)) {
      rows.push({ motivo, meta: null, actual: horas });
    }
  });

  rows.sort((a, b) => {
    const aOver = a.meta !== null && a.actual > a.meta ? 1 : 0;
    const bOver = b.meta !== null && b.actual > b.meta ? 1 : 0;
    if (aOver !== bOver) return bOver - aOver;
    return b.actual - a.actual;
  });

  const dataMonth = data?._dataMonth;
  const dataMonthLabel = dataMonth
    ? new Date(dataMonth + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    : null;

  return (
    <section style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px 24px', boxSizing: 'border-box' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--col-surface-md)', borderRadius: 24, padding: '24px 32px', boxShadow: 'var(--shadow-glass)', border: '1px solid var(--col-border-lg)', overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div>
            <p style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', margin: 0 }}>
              CONTROL DE PARADAS MENSUAL
            </p>
            <h2 style={{ fontSize: '18px', margin: 0, color: 'var(--col-text-primary)', fontWeight: 800, letterSpacing: '0.02em', textTransform: 'uppercase' }}>
              Paradas vs Meta
            </h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            {maquina && (
              <div className="tv-unit-badge" style={{ marginBottom: 4 }}>MAQUINA: {maquina}</div>
            )}
            {dataMonthLabel && (
              <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--col-text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
                {dataMonthLabel}
              </span>
            )}
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
          {rows.length > 0 ? (
            rows.map((row) => {
              const hasMeta = row.meta !== null;
              const isOver = hasMeta && row.actual > row.meta;
              const ratio = hasMeta && row.meta > 0 ? row.actual / row.meta : 0;
              const barPct = Math.min(ratio * 100, 100);
              const barColor = isOver ? '#ef4444' : ratio >= 0.75 ? 'var(--col-brand)' : '#22c55e';

              return (
                <div
                  key={row.motivo}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '7px 0',
                    borderBottom: '1px solid var(--col-border-lg)',
                  }}
                >
                  <div style={{ flex: '0 0 230px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--col-text-primary)', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                      {row.motivo}
                    </span>
                    <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--col-text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      META: {hasMeta ? `${fmt(row.meta)} h` : 'SIN META'}
                    </span>
                  </div>

                  <div style={{ flex: 1, height: 14, borderRadius: 7, background: 'var(--col-gauge-track)', overflow: 'hidden', position: 'relative' }}>
                    <div
                      style={{
                        width: `${barPct}%`,
                        height: '100%',
                        borderRadius: 7,
                        background: barColor,
                        boxShadow: isOver ? `0 0 10px ${barColor}` : 'none',
                        transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  </div>

                  <div style={{ flex: '0 0 130px', textAlign: 'right' }}>
                    <span className="stat-number" style={{ fontSize: '18px', fontWeight: 900, color: isOver ? '#ef4444' : 'var(--col-text-primary)' }}>
                      {fmt(row.actual)} h
                    </span>
                  </div>

                  <div style={{ flex: '0 0 190px', display: 'flex', justifyContent: 'flex-end' }}>
                    {isOver ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', textTransform: 'uppercase' }}>
                        <AlertTriangle size={11} /> Excede {fmt(row.actual - row.meta)} h
                      </span>
                    ) : hasMeta ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.3)', textTransform: 'uppercase' }}>
                        <CheckCircle2 size={11} /> Dentro de meta
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 10px', borderRadius: 6, fontSize: '10px', fontWeight: 900, letterSpacing: '0.06em', background: 'var(--col-surface-lg)', color: 'var(--col-text-muted)', border: '1px solid var(--col-border-lg)', textTransform: 'uppercase' }}>
                        <MinusCircle size={11} /> Sin meta
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <p style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--col-text-muted)' }}>
                SIN DATOS PARA ESTE PERÍODO
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
