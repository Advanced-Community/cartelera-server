"use client";

import { MantenimientoManager } from "@/components/mantenimiento-manager";
import { TelemetriaUmbrales } from "@/components/telemetria-umbrales";
import { Settings } from "lucide-react";

export default function MantenimientoAjustesPage() {
  return (
    <div className="space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-5 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Settings size={12} />
            MANTENIMIENTO // CONFIGURACIÓN
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            AJUSTES DE INGESTA
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Qué datos acepta el sistema y qué equipos o usuarios se descartan antes de llegar a las TVs.
          </p>
        </div>
      </header>
      <MantenimientoManager vista="exclusiones" />

      <TelemetriaUmbrales />

    </div>
  );
}
