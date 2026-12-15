import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const fmt = (n, d = 0) =>
  Number(n ?? 0).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

function buildMetas(metasParada, maquinaId) {
  if (!metasParada) return {};
  const map = {};
  const addSet = (set) => { if (set) set.forEach((m) => { map[m.motivo] = Number(m.meta_horas); }); };
  if (maquinaId) {
    const proceso = Number(maquinaId) <= 2 ? 'LAMINACION' : 'CORTE';
    addSet(metasParada[proceso]);
  } else {
    addSet(metasParada.LAMINACION);
    addSet(metasParada.CORTE);
  }
  return map;
}

function DesperdicioCard({ label, rawValue, unit }) {
  return (
    <motion.div
      className="tv-kpi tv-kpi--neutral"
      style={{
        display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 14px',
        background: 'transparent', border: '1px solid var(--col-border)',
      }}
    >
      <p style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--col-text-muted)', margin: 0 }}>
        {label}
      </p>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <p className="stat-number" style={{ fontSize: '38px', fontWeight: 900, color: 'var(--col-text-primary)', lineHeight: 1.1, margin: 0 }}>
          {rawValue}
        </p>
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--col-text-muted)', fontFamily: 'var(--font-mono)' }}>
          {unit}
        </span>
      </div>
    </motion.div>
  );
}

function TechKpi({ variant, label, value, unit, subtext }) {
  return (
    <div className={`tv-kpi tv-kpi--${variant}`} style={{ display: 'flex', flexDirection: 'column' }}>
      <p className="tv-kpi__label">{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
        <p className="stat-number tv-kpi__value">{value}</p>
        <span className="tv-kpi__unit">{unit}</span>
      </div>
      {subtext && (
        <div style={{ fontSize: '16px', fontWeight: 900, opacity: 0.85, marginTop: '8px', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em' }}>
          {subtext}
        </div>
      )}
    </div>
  );
}

export default function SlideMorrocelGeneral({ data, isLoading, maquina, maquina_id, hideUnitBadge }) {
  const resumenRows = data?.resumen ?? [];
  // Solo separar por máquina cuando las filas traen maquina_id (totales_paradas del Excel).
  // Las paradas crudas de la DB vienen agregadas por planta y sin maquina_id.
  const rawParadas = data?.paradas ?? [];
  const hasMachineIds = rawParadas.some((p) => p.maquina_id != null);
  const paradas = maquina_id && hasMachineIds
    ? rawParadas.filter((p) => Number(p.maquina_id) === Number(maquina_id))
    : rawParadas;
  const metas = buildMetas(data?.metas_parada, maquina_id);

  const fallbackMonth = data?._fallbackMonth;
  const dataMonth = data?._dataMonth;

  const resumen = maquina_id
    ? resumenRows.find((r) => Number(r.maquina_id) === Number(maquina_id)) || null
    : null;

  const totalMetros = resumen ? Number(resumen.total_metros ?? 0) : resumenRows.reduce((a, r) => a + Number(r.total_metros ?? 0), 0);

  // Desperdicio
  const desperdicio = resumen || {};
  const totalDespMl = resumen ? Number(desperdicio.desperdicio_ml ?? 0) : resumenRows.reduce((a, r) => a + Number(r.desperdicio_ml ?? 0), 0);
  const totalDespKg = resumen ? Number(desperdicio.desperdicio_kg ?? 0) : resumenRows.reduce((a, r) => a + Number(r.desperdicio_kg ?? 0), 0);

  const totalHorasParadas = paradas.reduce((a, p) => a + Number(p.total_horas ?? 0), 0);

  const chartData = paradas
    .map((p) => ({
      motivo: p.motivo,
      horas: Number(p.total_horas),
      pct: totalHorasParadas > 0 ? (Number(p.total_horas) / totalHorasParadas) * 100 : 0,
      meta: metas[p.motivo] ?? undefined,
    }))
    .sort((a, b) => b.horas - a.horas);

  const ITEMS_PER_PAGE = 5;
  const [currentPage, setCurrentPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(chartData.length / ITEMS_PER_PAGE));

  useEffect(() => setCurrentPage(0), [data, maquina_id]);

  useEffect(() => {
    if (totalPages <= 1) return;
    const interval = setInterval(() => setCurrentPage((p) => (p + 1) % totalPages), 4000);
    return () => clearInterval(interval);
  }, [totalPages]);

  const pageData = chartData.slice(currentPage * ITEMS_PER_PAGE, (currentPage + 1) * ITEMS_PER_PAGE);

  const dataMonthLabel = dataMonth
    ? new Date(dataMonth + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="slide-general" style={{ position: 'relative' }}>
      {fallbackMonth && (
        <div style={{ position: 'absolute', top: -12, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 20 }}>
          <span style={{
            background: 'var(--col-warn)', color: '#ffffffff', fontSize: '11px', fontWeight: 900,
            padding: '4px 16px', borderRadius: '50px', letterSpacing: '0.12em', textTransform: 'uppercase',
            fontFamily: 'var(--font-mono)', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          }}>
            MES ANTERIOR
          </span>
        </div>
      )}

      <div className="slide-general__kpis">
        <TechKpi label="METROS PRODUCIDOS" value={fmt(totalMetros)} unit="m" variant="primary" />
        <DesperdicioCard
          label="DESP. (M/L)" rawValue={fmt(totalDespMl, 1)} unit="m/l"
        />
        <DesperdicioCard
          label="DESP. KG" rawValue={fmt(totalDespKg, 1)} unit="KG"
        />
      </div>

      <section className="tv-panel-clean slide-general__chart">
        {maquina && !hideUnitBadge && <div className="tv-unit-badge">MAQUINA: {maquina}</div>}

        <header className="slide-general__chart-header">
          <h2>PARADAS</h2>
          {dataMonthLabel && <span className="slide-general__chart-sub">{dataMonthLabel}</span>}
        </header>

        <div className="slide-general__chart-body">
          {chartData.length > 0 ? (
            <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  className="slide-general__chart-list"
                  style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}
                >
                  {pageData.map((entry) => {
                    const isOverMeta = entry.meta !== undefined && entry.horas > entry.meta;
                    const barColor = isOverMeta ? '#ef4444' : '#22c55e';
                    return (
                      <div key={entry.motivo} className="parada-row">
                        <div className="parada-row__info">
                          <span className="parada-row__name">{entry.motivo}</span>
                          <span className="parada-row__value">
                            {fmt(entry.horas, 1)} h
                            <span className="parada-row__time">({fmt(entry.pct, 0)}%)</span>
                          </span>
                        </div>
                        <div className="parada-row__bar-container">
                          <div
                            className="parada-row__bar-fill"
                            style={{
                              width: `${Math.min(entry.pct, 100)}%`,
                              backgroundColor: barColor,
                              boxShadow: isOverMeta ? '0 0 8px #ef4444' : 'none',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '9px', fontWeight: 700, color: barColor, marginTop: 1 }}>
                          {isOverMeta
                            ? `▲ supera meta ${fmt(entry.meta, 1)}h`
                            : entry.meta !== undefined ? `✓ meta ${fmt(entry.meta, 1)}h` : 'sin meta'}
                        </span>
                      </div>
                    );
                  })}
                </motion.div>
              </AnimatePresence>

              {totalPages > 1 && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 4, zIndex: 10 }}>
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <div key={idx} style={{
                      width: idx === currentPage ? 10 : 4, height: 4, borderRadius: 2,
                      background: idx === currentPage ? 'var(--col-brand)' : 'var(--col-text-muted)',
                      opacity: idx === currentPage ? 1 : 0.4, transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <p style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--col-text-muted)' }}>
                SIN PARADAS REGISTRADAS
              </p>
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
