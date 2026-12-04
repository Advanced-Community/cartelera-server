"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Tv,
  Megaphone,
  ClipboardList,
  FileSpreadsheet,
  Users,
  Settings,
  ShieldCheck,
  ArrowRight,
  Factory,
  Cpu,
  Wifi,
  LayoutDashboard,
  Wrench,
  HardHat
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useCompany, type CompanyFilter } from "@/contexts/company-context";
import { cn } from "@/lib/utils";

interface Module {
  href: string;
  icon: typeof LayoutDashboard;
  title: string;
  description: string;
  badge: string;
  roles: string[];
}

type AccentTheme = {
  label: string;
  short: string;
  code: string;
  iconText: string;
  iconBg: string;
  iconBorder: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  dot: string;
  blob: string;
  glow: string;
  indexText: string;
  borderHover: string;
  ring: string;
};

const accentThemes: Record<CompanyFilter, AccentTheme> = {
  curex: {
    label: "CUREX C.A.",
    short: "CUREX",
    code: "EMP - 02",
    iconText: "text-amber-500",
    iconBg: "bg-amber-500/10",
    iconBorder: "border-amber-500/25",
    chipBg: "bg-amber-500/10",
    chipBorder: "border-amber-500/25",
    chipText: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    blob: "from-amber-500/20",
    glow: "group-hover:shadow-[0_24px_70px_-24px_rgba(245,158,11,0.45)]",
    indexText: "text-amber-500/40 group-hover:text-amber-500",
    borderHover: "group-hover:border-amber-500/40",
    ring: "group-hover:ring-4 group-hover:ring-amber-500/10",
  },
  morrocel: {
    label: "MORROCEL C.A.",
    short: "MORROCEL",
    code: "EMP - 01",
    iconText: "text-[#b39a66] dark:text-[#e9dbb8]",
    iconBg: "bg-[#b39a66]/10",
    iconBorder: "border-[#b39a66]/30",
    chipBg: "bg-[#b39a66]/10",
    chipBorder: "border-[#b39a66]/30",
    chipText: "text-[#8f7849] dark:text-[#e6d7ae]",
    dot: "bg-[#c4ae7e]",
    blob: "from-[#c4ae7e]/20",
    glow: "group-hover:shadow-[0_24px_70px_-24px_rgba(196,174,126,0.45)]",
    indexText: "text-[#c4ae7e]/40 group-hover:text-[#c4ae7e]",
    borderHover: "group-hover:border-[#c4ae7e]/50",
    ring: "group-hover:ring-4 group-hover:ring-[#c4ae7e]/15",
  },
  mantenimiento: {
    label: "MANTENIMIENTO",
    short: "MANTENIMIENTO",
    code: "EMP - 03",
    iconText: "text-sky-500",
    iconBg: "bg-sky-500/10",
    iconBorder: "border-sky-500/25",
    chipBg: "bg-sky-500/10",
    chipBorder: "border-sky-500/25",
    chipText: "text-sky-600 dark:text-sky-400",
    dot: "bg-sky-500",
    blob: "from-sky-500/20",
    glow: "group-hover:shadow-[0_24px_70px_-24px_rgba(14,165,233,0.45)]",
    indexText: "text-sky-500/40 group-hover:text-sky-500",
    borderHover: "group-hover:border-sky-500/40",
    ring: "group-hover:ring-4 group-hover:ring-sky-500/10",
  },
};

const curexModules: Module[] = [
  {
    href: "/admin/informations",
    icon: Megaphone,
    title: "Información Diaria",
    description: "Publicación y control de avisos e información general para la cartelera digital.",
    badge: "CARTELERA DIGITAL",
    roles: ["admin", "editor", "visor"],
  },
  {
    href: "/admin/produccion-informativa",
    icon: ClipboardList,
    title: "Producción Informativa",
    description: "Asignación, seguimiento y control de metas y tareas diarias por máquina.",
    badge: "PLANIFICACIÓN // METAS",
    roles: ["admin", "editor", "visor"],
  },
  {
    href: "/admin/production",
    icon: FileSpreadsheet,
    title: "Producción",
    description: "Bitácora de registros de planta, importación de Excel y totales manuales.",
    badge: "BITÁCORA // REGISTROS",
    roles: ["admin", "editor", "operador"],
  },
  {
    href: "/admin/tvs",
    icon: Tv,
    title: "TV Gestión",
    description: "Pantallas registradas y acceso directo a la cartelera digital de cada TV.",
    badge: "CARTELERA // PANTALLAS",
    roles: ["admin", "editor", "operador", "visor"],
  },
  {
    href: "/admin/usuarios",
    icon: Users,
    title: "Usuarios",
    description: "Administración de cuentas, roles y permisos del personal CUREX.",
    badge: "SEGURIDAD // ACCESO",
    roles: ["admin"],
  },
  {
    href: "/admin/settings",
    icon: Settings,
    title: "Ajustes",
    description: "Configuración de apariencia, temas visuales y preferencias de interfaz.",
    badge: "SISTEMA // PREFERENCIAS",
    roles: ["admin", "editor", "visor"],
  },
];

const morrocelModules: Module[] = [
  {
    href: "/admin/morrocel/informacion",
    icon: Megaphone,
    title: "Información Diaria",
    description: "Publicación y control de avisos e información general para la cartelera digital.",
    badge: "CARTELERA DIGITAL",
    roles: ["admin", "editor", "visor"],
  },
  {
    href: "/admin/morrocel/produccion-informativa",
    icon: ClipboardList,
    title: "Producción Informativa",
    description: "Asignación, seguimiento y control de metas y tareas diarias por máquina.",
    badge: "PLANIFICACIÓN // METAS",
    roles: ["admin", "editor", "visor"],
  },
  {
    href: "/admin/morrocel/trabajos",
    icon: FileSpreadsheet,
    title: "Producción",
    description: "Bitácora de registros de planta, importación de Excel y totales manuales.",
    badge: "BITÁCORA // REGISTROS",
    roles: ["admin", "editor", "operador"],
  },
  {
    href: "/admin/morrocel/tvs",
    icon: Tv,
    title: "TV Gestión",
    description: "Pantallas registradas y acceso directo a la cartelera digital de cada TV.",
    badge: "CARTELERA // PANTALLAS",
    roles: ["admin"],
  },
  {
    href: "/admin/morrocel/usuarios",
    icon: Users,
    title: "Usuarios",
    description: "Administración de cuentas, roles y permisos del personal MORROCEL.",
    badge: "SEGURIDAD // ACCESO",
    roles: ["admin"],
  },
  {
    href: "/admin/morrocel/settings",
    icon: Settings,
    title: "Ajustes",
    description: "Configuración de apariencia, temas visuales y preferencias de interfaz.",
    badge: "SISTEMA // PREFERENCIAS",
    roles: ["admin", "editor", "visor"],
  },
];

const mantenimientoModules: Module[] = [
  {
    href: "/admin/mantenimiento/ordenes",
    icon: Wrench,
    title: "Órdenes y Solicitudes",
    description: "Gestión de solicitudes y órdenes de trabajo de mantenimiento, estados y prioridades.",
    badge: "MANTENIMIENTO // ÓRDENES",
    roles: ["admin", "editor", "operador", "visor"],
  },
  {
    href: "/admin/mantenimiento/tecnicos",
    icon: HardHat,
    title: "Técnicos",
    description: "Lista editable de técnicos encargados para asignar a las órdenes de trabajo.",
    badge: "MANTENIMIENTO // PERSONAL",
    roles: ["admin", "editor", "visor"],
  },
  {
    href: "/admin/mantenimiento/pantallas",
    icon: LayoutDashboard,
    title: "Pantallas TV",
    description: "Elige qué indicadores muestra cada TV, en qué formato y con qué plantilla.",
    badge: "CONTENIDO // TV",
    roles: ["admin", "editor"],
  },
  {
    href: "/admin/mantenimiento/ajustes",
    icon: Settings,
    title: "Ajustes",
    description: "Configuración de apariencia, temas visuales y preferencias de interfaz.",
    badge: "SISTEMA // PREFERENCIAS",
    roles: ["admin", "editor", "visor"],
  },
];

const roleLabels: Record<string, string> = {
  admin: "ADMINISTRADOR",
  editor: "EDITOR",
  operador: "OPERADOR",
  visor: "VISOR",
};

export function AdminHome() {
  const { user } = useAuth();
  const { selectedCompany, isAdmin } = useCompany();

  const empresa = user?.empresa?.toLowerCase() || "";
  const company: CompanyFilter = isAdmin
    ? selectedCompany
    : empresa.includes("morrocel")
    ? "morrocel"
    : empresa.includes("mantenimiento")
    ? "mantenimiento"
    : "curex";

  const theme = accentThemes[company];
  const modules =
    company === "curex" ? curexModules : company === "morrocel" ? morrocelModules : mantenimientoModules;
  const visibleModules = useMemo(
    () => modules.filter((m) => m.roles.includes(user?.rol ?? "")),
    [modules, user?.rol]
  );

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const fullName = user ? `${user.nombre ?? ""} ${user.apellido ?? ""}`.trim() : "Administrador";
  const fecha = now.toLocaleDateString("es-ES", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  const hora = now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="space-y-8 pb-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* ══════════════════ HEADER ══════════════════ */}
      <header className="relative overflow-hidden rounded-3xl border border-white/[0.06] bg-white dark:bg-zinc-900/40 p-7 md:p-10">
        {/* decorative orbs */}
        <div className={cn("pointer-events-none absolute -top-24 -right-20 h-80 w-80 rounded-full bg-gradient-to-br to-transparent blur-3xl", theme.blob)} />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-gradient-to-tr to-transparent blur-3xl opacity-60 dark:opacity-30" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Branding */}
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm", theme.iconBg, theme.iconBorder)}>
                {company === "curex" ? (
                  <img src="/logo-curex.png" alt="Curex" className="h-8 w-8 object-contain" style={{ mixBlendMode: "multiply" }} />
                ) : company === "mantenimiento" ? (
                  <Wrench className={theme.iconText} size={30} strokeWidth={2.2} />
                ) : (
                  <Factory className={theme.iconText} size={30} strokeWidth={2.2} />
                )}
              </div>
              <div className="space-y-1">
                <p className={cn("text-[9px] font-black uppercase tracking-[0.35em]", theme.chipText)}>
                  PANEL DE CONTROL ADMINISTRATIVO
                </p>
                <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-foreground leading-none">
                  {theme.short}
                </h1>
              </div>
            </div>

            <p className="text-sm font-medium text-muted-foreground leading-relaxed max-w-xl">
              Bienvenido, <span className="font-black text-foreground uppercase tracking-wider">{fullName}</span>.
              Seleccione un módulo para comenzar a operar en {theme.short}.
            </p>

            {/* Info chips */}
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[8px] font-black uppercase tracking-widest", theme.chipBg, theme.chipBorder, theme.chipText)}>
                <ShieldCheck size={11} /> {roleLabels[user?.rol ?? ""] || "SIN ACCESO"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[8px] font-black uppercase tracking-widest text-muted-foreground">
                <Cpu size={11} /> {theme.code}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[8px] font-black uppercase tracking-widest text-muted-foreground">
                <Wifi size={11} /> BILLBOARD_SYNC ACTIVE
              </span>
            </div>
          </div>

          {/* Clock / date block */}
          <div className="flex lg:flex-col items-center lg:items-end gap-2 lg:gap-3">
            <div className="text-right">
              <p className="font-mono text-2xl md:text-3xl font-black tracking-tight text-foreground tabular-nums">
                {hora}
              </p>
              <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-muted-foreground capitalize">
                {fecha}
              </p>
            </div>
            <div className={cn("h-1.5 w-24 rounded-full bg-gradient-to-r opacity-80", company === "curex" ? "from-amber-500" : company === "mantenimiento" ? "from-sky-500" : "from-[#c4ae7e]")} />
          </div>
        </div>

        {/* subtle bottom scan line */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      </header>

      {/* ══════════════════ SECTION LABEL ══════════════════ */}
      <div className="flex items-center gap-4">
        <span className={cn("h-2 w-2 rounded-full animate-pulse", theme.dot)} />
        <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-foreground">
          Módulos // {theme.short}
        </h2>
        <div className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground tabular-nums">
          {String(visibleModules.length).padStart(2, "0")} ACCESOS
        </span>
      </div>

      {/* ══════════════════ MODULE CARDS ══════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {visibleModules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className={cn(
                "group relative flex min-h-[218px] flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.06] bg-white dark:bg-zinc-900/40 p-6 transition-all duration-500 hover:-translate-y-1.5",
                theme.borderHover,
                theme.glow,
                theme.ring
              )}
            >
              {/* gradient blob */}
              <div className={cn("pointer-events-none absolute -top-16 -right-14 h-48 w-48 rounded-full bg-gradient-to-br to-transparent blur-3xl opacity-60 transition-opacity duration-500 group-hover:opacity-100", theme.blob)} />

              {/* icon + arrow */}
              <div className="relative z-10 flex items-start justify-between">
                <div className={cn("flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-500 group-hover:scale-110 group-hover:rounded-3xl", theme.iconBg, theme.iconBorder)}>
                  <Icon size={26} strokeWidth={2} className={cn("transition-colors duration-300", theme.iconText)} />
                </div>
                <ArrowRight
                  size={20}
                  className="mt-1.5 text-zinc-400 transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5 group-hover:scale-110"
                />
              </div>

              {/* copy */}
              <div className="relative z-10 mt-6 space-y-2.5">
                <span className={cn("inline-block rounded-full border px-2.5 py-0.5 text-[8px] font-black uppercase tracking-[0.2em]", theme.chipBg, theme.chipBorder, theme.chipText)}>
                  {m.badge}
                </span>
                <h3 className="text-xl font-black uppercase tracking-tight text-foreground leading-tight group-hover:text-brand-dark transition-colors">
                  {m.title}
                </h3>
                <p className="text-[12px] font-medium text-muted-foreground leading-relaxed line-clamp-2">
                  {m.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* status footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
        <span>Dev_Port: 042 // Multi-Empresa v4.2.0</span>
        <span className="inline-flex items-center gap-2">
          <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", theme.dot)} />
          SISTEMA OPERATIVO // {theme.short}
        </span>
      </footer>
    </div>
  );
}