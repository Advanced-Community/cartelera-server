"use client";

import { useState } from "react";
import { TvDashboard } from "@/components/tv-dashboard";
import { TvVariablesConfigurator } from "@/components/tv-variables-configurator";
import { Monitor, SlidersHorizontal, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

type TabId = "variables" | "equipos";

export default function MantenimientoPantallasPage() {
  const [tab, setTab] = useState<TabId>("variables");

  const TABS = [
    { id: "variables" as const, label: "Variables", icon: SlidersHorizontal },
    { id: "equipos" as const, label: "Equipos TV", icon: Monitor },
  ];

  return (
    <div className="space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-5 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Wrench size={12} />
            MANTENIMIENTO // CONTENIDO
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            PANTALLAS DE TELEVISIÓN
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Elige qué indicadores se muestran, en qué formato y con qué plantilla. Vista previa en vivo incluida.
          </p>
        </div>
      </header>

      <div className="flex gap-1 bg-zinc-900/50 p-1.5 rounded-2xl w-fit border border-zinc-800">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-200",
                active
                  ? "bg-brand text-white shadow-lg shadow-brand/20"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
              )}
            >
              <Icon size={14} />
              {item.label}
            </button>
          );
        })}
      </div>

      <section className="animate-in fade-in slide-in-from-bottom-3 duration-500">
        {tab === "variables" ? <TvVariablesConfigurator /> : <TvDashboard />}
      </section>
    </div>
  );
}
