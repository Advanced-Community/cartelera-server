"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Wrench,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowUpRight,
  Activity,
  HardHat,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { API_BASE_URL } from "@/lib/api-config";
import { cn } from "@/lib/utils";

const EMPRESA_MANTENIMIENTO = 3;

interface Bundle {
  mes: string;
  kpis: {
    ot_abiertas: number;
    ot_progreso: number;
    ot_espera: number;
    ot_cerradas_hoy: number;
    ot_antiguedad: number;
    horas_detencion_mes: number;
    total_abiertas: number;
  };
  ratio_preventivo_correctivo: { preventivos: number; correctivos: number; pct_preventivo: number };
  rankings: {
    equipos_ot: { equipo: string; total: number }[];
    equipos_horas: { equipo: string; total: number }[];
  };
  listas: {
    ots_abiertas: { codigo_ot: string | null; equipo: string; estado: string; prioridad: string }[];
    solicitudes_sin_ot: { equipo: string; descripcion: string | null; reportada_por: string | null }[];
  };
}

const MODULES = [
  {
    href: "/admin/mantenimiento/ordenes",
    icon: Wrench,
    title: "Órdenes y Solicitudes",
    desc: "Alta, edición, cierre y seguimiento de OTs.",
  },
  {
    href: "/admin/mantenimiento/tecnicos",
    icon: HardHat,
    title: "Técnicos",
    desc: "Lista editable de técnicos encargados para asignar a las OTs.",
  },
  {
    href: "/admin/mantenimiento/pantallas",
    icon: LayoutDashboard,
    title: "Pantallas TV",
    desc: "Indicadores, formatos, layouts y duración por pantalla.",
  },
  {
    href: "/admin/mantenimiento/ajustes",
    icon: Settings,
    title: "Ajustes",
    desc: "Filtros de ingesta y exclusiones de equipos/usuarios.",
  },
];

export default function MantenimientoHomePage() {
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/mantenimiento?empresa_id=${EMPRESA_MANTENIMIENTO}`);
      const json = await res.json();
      if (json?.success && json.data) setBundle(json.data);
    } catch {
      /* silencioso: la portada no debe bloquear el panel */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = bundle?.kpis;
  const maxRanking = Math.max(1, ...(bundle?.rankings.equipos_ot || []).map((r) => r.total));

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-6">
        <Loader2 size={44} className="animate-spin text-brand" />
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.5em]">Consultando KPIs...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-5 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Activity size={12} />
            MANTENIMIENTO // PANEL
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            Indicadores de Planta — {bundle?.mes}
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Resumen consolidado de solicitudes y órdenes de trabajo alimentado por SYSMAN.
          </p>
        </div>
        <ButtonRefresh onClick={load} />
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={AlertTriangle} label="OTs Abiertas" value={kpis?.total_abiertas ?? 0} tone="warn" />
        <Kpi icon={Clock} label="Horas de Detención" value={kpis?.horas_detencion_mes ?? 0} suffix="h" tone="brand" />
        <Kpi icon={CheckCircle2} label="Cerradas (mes)" value={kpis?.ot_cerradas_hoy ?? 0} tone="ok" />
        <Kpi icon={TrendingUp} label="Antigüedad Media" value={kpis?.ot_antiguedad ?? 0} suffix="d" tone="info" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ratio preventivo/correctivo */}
        <Card className="p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-5">
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground">Mix de Intervención</p>
          <div className="flex items-end gap-6">
            <div>
              <p className="text-4xl font-black text-sky-500 leading-none">
                {bundle?.ratio_preventivo_correctivo.pct_preventivo ?? 0}%
              </p>
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mt-2">Preventivo</p>
            </div>
            <div className="flex-1 space-y-3">
              <Bar
                label="Preventivos"
                value={bundle?.ratio_preventivo_correctivo.preventivos ?? 0}
                total={
                  (bundle?.ratio_preventivo_correctivo.preventivos ?? 0) +
                  (bundle?.ratio_preventivo_correctivo.correctivos ?? 0)
                }
                color="bg-sky-500"
              />
              <Bar
                label="Correctivos"
                value={bundle?.ratio_preventivo_correctivo.correctivos ?? 0}
                total={
                  (bundle?.ratio_preventivo_correctivo.preventivos ?? 0) +
                  (bundle?.ratio_preventivo_correctivo.correctivos ?? 0)
                }
                color="bg-amber-500"
              />
            </div>
          </div>
        </Card>

        {/* Ranking equipos */}
        <Card className="lg:col-span-2 p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-5">
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground">
            Equipos con más OTs ({bundle?.mes})
          </p>
          <div className="space-y-3">
            {(bundle?.rankings.equipos_ot || []).slice(0, 6).map((r, i) => (
              <div key={r.equipo} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wide">
                  <span className="text-foreground truncate max-w-[70%]">
                    <span className="text-muted-foreground mr-2 font-mono">{i + 1}.</span>
                    {r.equipo}
                  </span>
                  <span className="font-mono text-brand">{r.total}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-sky-500 to-brand rounded-full" style={{ width: `${(r.total / maxRanking) * 100}%` }} />
                </div>
              </div>
            ))}
            {(bundle?.rankings.equipos_ot || []).length === 0 && (
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sin datos en el mes</p>
            )}
          </div>
        </Card>
      </div>

      {/* Listas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-4">
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground">OTs Abiertas ({bundle?.listas.ots_abiertas.length ?? 0})</p>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {bundle?.listas.ots_abiertas.slice(0, 12).map((ot, i) => (
              <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/40 border border-border">
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase truncate text-foreground">{ot.equipo}</p>
                  <p className="text-[9px] text-muted-foreground font-mono">{ot.codigo_ot || "sin código"}</p>
                </div>
                <span
                  className={cn(
                    "text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-md shrink-0",
                    ot.prioridad === "critica"
                      ? "bg-red-500/10 text-red-500"
                      : ot.prioridad === "alta"
                      ? "bg-amber-500/10 text-amber-500"
                      : "bg-brand/10 text-brand"
                  )}
                >
                  {ot.estado.replace("_", " ")}
                </span>
              </div>
            ))}
            {bundle?.listas.ots_abiertas.length === 0 && (
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sin OTs abiertas</p>
            )}
          </div>
        </Card>

        <Card className="p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-4">
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground">
            Solicitudes sin OT ({bundle?.listas.solicitudes_sin_ot.length ?? 0})
          </p>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {bundle?.listas.solicitudes_sin_ot.slice(0, 12).map((s, i) => (
              <div key={i} className="p-3 rounded-lg bg-muted/40 border border-border">
                <p className="text-[11px] font-black uppercase truncate text-foreground">{s.equipo}</p>
                <p className="text-[10px] text-muted-foreground truncate">{s.descripcion || "Sin descripción"}</p>
                <p className="text-[9px] text-muted-foreground/70 mt-1 font-mono">{s.reportada_por || "anónimo"}</p>
              </div>
            ))}
            {bundle?.listas.solicitudes_sin_ot.length === 0 && (
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sin solicitudes pendientes</p>
            )}
          </div>
        </Card>
      </div>

      {/* Módulos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {MODULES.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="group p-6 rounded-2xl bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/[0.05] hover:border-brand/40 transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center">
                  <Icon size={20} className="text-brand" />
                </div>
                <ArrowUpRight size={16} className="text-muted-foreground group-hover:text-brand transition-colors" />
              </div>
              <p className="text-xs font-black uppercase tracking-widest text-foreground">{m.title}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider leading-relaxed">{m.desc}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function ButtonRefresh({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="self-start px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 rounded-lg text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white transition-all"
    >
      Actualizar
    </button>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  suffix,
  tone,
}: {
  icon: typeof Wrench;
  label: string;
  value: number;
  suffix?: string;
  tone: "brand" | "warn" | "ok" | "info";
}) {
  const tones = {
    brand: "text-brand bg-brand/10 border-brand/20",
    warn: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    ok: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    info: "text-sky-500 bg-sky-500/10 border-sky-500/20",
  };
  return (
    <Card className="p-6 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-4">
      <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center", tones[tone])}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-3xl font-black text-foreground leading-none">
          {value}
          {suffix && <span className="text-base text-muted-foreground ml-1">{suffix}</span>}
        </p>
        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mt-2">{label}</p>
      </div>
    </Card>
  );
}

function Bar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[9px] font-black uppercase tracking-widest">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground font-mono">{pct}%</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
