"use client";

import { MantenimientoManager } from "@/components/mantenimiento-manager";
import { TelemetriaUmbrales } from "@/components/telemetria-umbrales";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import { Check, Moon, Settings, Sun } from "lucide-react";

export default function MantenimientoAjustesPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-zinc-200/5 dark:border-white/[0.04] bg-zinc-100/50 dark:bg-zinc-900/30 p-5 rounded-lg relative overflow-hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.35em] text-brand">
            <Settings size={12} />
            MANTENIMIENTO // CONFIGURACIÓN
          </div>
          <h1 className="text-base font-black tracking-widest text-foreground uppercase mt-1">
            AJUSTES DEL SISTEMA
          </h1>
          <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider leading-relaxed">
            Apariencia del panel y reglas de ingesta para el módulo de mantenimiento.
          </p>
        </div>
      </header>

      <section className="space-y-4 max-w-2xl">
        <div className="flex items-center gap-3 px-2">
          <div className="h-[10px] w-4 bg-brand/30" />
          <h2 className="text-[15px] font-black text-muted-foreground uppercase tracking-[0.4em]">Apariencia</h2>
        </div>

        <div className="space-y-1">
          {[
            { id: "dark", label: "Modo Oscuro", icon: Moon, desc: "Interfaz optimizada para entornos industriales con poca luz" },
            { id: "light", label: "Modo Claro", icon: Sun, desc: "Alta legibilidad para entornos de oficina con luz natural" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTheme(item.id as "dark" | "light")}
              className={cn(
                "w-full group flex items-center justify-between p-4 rounded-xl transition-all duration-200 border border-transparent",
                theme === item.id ? "bg-brand/5 border-brand/20 shadow-inner" : "hover:bg-muted/30"
              )}
            >
              <div className="flex items-center gap-4 text-left">
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
                    theme === item.id ? "bg-brand text-white" : "bg-muted text-muted-foreground group-hover:bg-muted/80"
                  )}
                >
                  <item.icon size={18} />
                </div>
                <div className="space-y-0.5">
                  <p className={cn("text-[11px] font-black uppercase tracking-widest", theme === item.id ? "text-brand" : "text-foreground")}>
                    {item.label}
                  </p>
                  <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-tight opacity-60">
                    {item.desc}
                  </p>
                </div>
              </div>
              {theme === item.id && (
                <div className="w-5 h-5 rounded-full bg-brand flex items-center justify-center shadow-[0_0_10px_rgba(184,115,51,0.3)]">
                  <Check size={12} className="text-white" strokeWidth={3} />
                </div>
              )}
            </button>
          ))}
        </div>
      </section>

      <MantenimientoManager vista="exclusiones" />

      <TelemetriaUmbrales />

    </div>
  );
}
