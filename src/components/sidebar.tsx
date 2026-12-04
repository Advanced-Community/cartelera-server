"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  ClipboardList,
  Settings,
  LogOut,
  ShieldCheck,
  Megaphone,
  User as UserIcon,
  Factory,
  Cpu,
  FileSpreadsheet,
  Wrench,
  HardHat
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/auth-provider";
import { useCompany, type CompanyFilter } from "@/contexts/company-context";

interface MenuItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles: string[];
  companies: CompanyFilter[]; // which companies show this item
}

const allMenuItems: MenuItem[] = [
  { name: "Inicio", href: "/admin", icon: Home, roles: ["admin", "editor", "operador", "visor"], companies: ["curex"] },
  { name: "TVs", href: "/admin/tvs", icon: LayoutDashboard, roles: ["admin", "editor", "operador", "visor"], companies: ["curex"] },
  { name: "Producción General", href: "/admin/production", icon: ClipboardList, roles: ["admin", "editor", "operador"], companies: ["curex"] },
  { name: "Información Diaria", href: "/admin/informations", icon: Megaphone, roles: ["admin", "editor", "visor"], companies: ["curex"] },
  { name: "Producción Informativa", href: "/admin/produccion-informativa", icon: ClipboardList, roles: ["admin", "editor", "visor"], companies: ["curex"] },
  { name: "Usuarios", href: "/admin/usuarios", icon: ShieldCheck, roles: ["admin"], companies: ["curex"] },
  { name: "Ajustes", href: "/admin/settings", icon: Settings, roles: ["admin", "editor", "visor"], companies: ["curex"] },
];

const morrocelMenuItems: MenuItem[] = [
  { name: "Inicio", href: "/admin/morrocel", icon: Home, roles: ["admin", "editor", "operador", "visor"], companies: ["morrocel"] },
  { name: "TVs", href: "/admin/morrocel/tvs", icon: LayoutDashboard, roles: ["admin"], companies: ["morrocel"] },
  { name: "Producción", href: "/admin/morrocel/trabajos", icon: FileSpreadsheet, roles: ["admin", "editor", "operador"], companies: ["morrocel"] },
  { name: "Información Diaria", href: "/admin/morrocel/informacion", icon: Megaphone, roles: ["admin", "editor", "visor"], companies: ["morrocel"] },
  { name: "Producción Informativa", href: "/admin/morrocel/produccion-informativa", icon: ClipboardList, roles: ["admin", "editor", "visor"], companies: ["morrocel"] },
  { name: "Usuarios", href: "/admin/morrocel/usuarios", icon: ShieldCheck, roles: ["admin"], companies: ["morrocel"] },
  { name: "Ajustes", href: "/admin/morrocel/settings", icon: Settings, roles: ["admin", "editor", "visor"], companies: ["morrocel"] },
];

const mantenimientoMenuItems: MenuItem[] = [
  { name: "Inicio", href: "/admin/mantenimiento", icon: Home, roles: ["admin", "editor", "operador", "visor"], companies: ["mantenimiento"] },
  { name: "Órdenes y Solicitudes", href: "/admin/mantenimiento/ordenes", icon: Wrench, roles: ["admin", "editor", "operador", "visor"], companies: ["mantenimiento"] },
  { name: "Técnicos", href: "/admin/mantenimiento/tecnicos", icon: HardHat, roles: ["admin", "editor", "visor"], companies: ["mantenimiento"] },
  { name: "Pantallas TV", href: "/admin/mantenimiento/pantallas", icon: LayoutDashboard, roles: ["admin", "editor"], companies: ["mantenimiento"] },
  { name: "Ajustes", href: "/admin/mantenimiento/ajustes", icon: Settings, roles: ["admin", "editor", "visor"], companies: ["mantenimiento"] },
];

const companyLabels: Record<CompanyFilter, string> = {
  curex: "CUREX",
  morrocel: "MORROCEL",
  mantenimiento: "MANTENIMIENTO",
};

const companyColors: Record<CompanyFilter, string> = {
  curex: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  morrocel: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  mantenimiento: "text-sky-400 bg-sky-500/10 border-sky-500/20",
};

const roleLabels: Record<string, string> = {
  admin: "ADMINISTRADOR",
  editor: "EDITOR",
  operador: "OPERADOR",
  visor: "VISOR",
};

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { selectedCompany, setSelectedCompany, isAdmin } = useCompany();

  // For admin: merge all items and filter by role + selected company
  // For non-admin: show only their company's items
  const menuItems = (() => {
    if (isAdmin) {
      const merged = [...allMenuItems, ...morrocelMenuItems, ...mantenimientoMenuItems];
      return merged
        .filter((item) => item.roles.includes(user?.rol ?? ""))
        .filter((item) => item.companies.includes(selectedCompany));
    }
    // Non-admin: show only their company
    const empresa = user?.empresa?.toLowerCase() || "";
    const items = empresa.includes("morrocel")
      ? morrocelMenuItems
      : empresa.includes("mantenimiento")
      ? mantenimientoMenuItems
      : allMenuItems;
    return items.filter((item) => item.roles.includes(user?.rol ?? ""));
  })();

  // Deduplicate items with the same name/href (safe guard)
  const uniqueMenuItems = menuItems.reduce<MenuItem[]>((acc, item) => {
    const existing = acc.find((a) => a.name === item.name && a.href === item.href);
    if (!existing) acc.push(item);
    return acc;
  }, []);

  const logoHref = isAdmin
    ? "/admin"
    : user?.empresa?.toLowerCase().includes("morrocel")
    ? "/admin/morrocel"
    : user?.empresa?.toLowerCase().includes("mantenimiento")
    ? "/admin/mantenimiento"
    : "/admin";

  const empresaLabel = isAdmin
    ? companyLabels[selectedCompany]
    : user?.empresa?.toUpperCase() || "CARTELERA";

  return (
    <aside className="sidebar-dark-theme w-72 bg-zinc-950 border-r border-white/[0.03] flex flex-col h-screen sticky top-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-brand/5 via-transparent to-transparent pointer-events-none opacity-100" />

      <div className="p-8 relative">
        <Link href={logoHref} className="flex items-center gap-4 group">
          <div className="relative">
            <div className="w-11 h-11 bg-zinc-900/50 border border-zinc-800 rounded-xl flex items-center justify-center p-2 shadow-[0_0_15px_rgba(249,115,22,0.15)] group-hover:scale-105 transition-all duration-500">
              {(isAdmin && selectedCompany === "mantenimiento") || user?.empresa?.toLowerCase().includes("mantenimiento") ? (
                <Wrench className="text-brand" size={20} />
              ) : user?.empresa?.toLowerCase().includes("morrocel") && !isAdmin ? (
                <Factory className="text-brand" size={20} />
              ) : (
                <img src="/logo-curex.png" alt="Logo" className="w-full h-full object-contain" style={{ mixBlendMode: 'multiply' }} />
              )}
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-zinc-950 rounded-full" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter text-white group-hover:text-brand transition-colors leading-none">
              {empresaLabel} <span className="text-brand">ADMIN</span>
            </h1>
            <p className="text-[7px] uppercase font-black tracking-[0.4em] text-zinc-500 mt-1.5 flex items-center gap-1.5">
              <Cpu size={8} /> SISTEMA CENTRAL v4.2
            </p>
          </div>
        </Link>
      </div>

      {/* Company Selector — Admin Only */}
      {isAdmin && (
        <div className="px-4 pb-3">
          <div className="flex gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800/50">
            {(["curex", "morrocel", "mantenimiento"] as CompanyFilter[]).map((company) => (
              <button
                key={company}
                onClick={() => setSelectedCompany(company)}
                className={cn(
                  "flex-1 py-2 px-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all duration-200 border",
                  selectedCompany === company
                    ? companyColors[company] + " border-current"
                    : "text-zinc-600 hover:text-zinc-400 border-transparent"
                )}
              >
                {companyLabels[company]}
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto overflow-x-hidden transition-all duration-300 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden relative">
        {uniqueMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all group relative overflow-hidden",
                isActive
                  ? "bg-brand/10 text-brand border border-brand/20 shadow-[0_0_15px_rgba(184,115,51,0.03)]"
                  : "text-zinc-500 hover:text-white hover:bg-white/[0.02]"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/4 h-1/2 w-[3px] bg-brand rounded-r-full shadow-[0_0_10px_rgba(184,115,51,1)]" />
              )}
              <Icon size={18} className={cn(
                "transition-all duration-300",
                isActive ? "text-brand scale-110 drop-shadow-[0_0_8px_rgba(184,115,51,0.3)]" : "group-hover:text-white"
              )} />
              <span className="relative z-10 flex-1">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-5 border-t border-white/[0.03] bg-zinc-950">
        <div className="flex items-center justify-between gap-3 mb-2 px-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/[0.05] flex items-center justify-center text-brand overflow-hidden shadow-sm">
              {user ? <span className="font-black text-xs">{user.nombre[0]}{user.apellido[0]}</span> : <UserIcon size={16} />}
            </div>
            <div>
              <p className="text-[10px] font-black text-white uppercase tracking-tighter leading-none">
                {user ? `${user.nombre} ${user.apellido}` : "Operador_01"}
              </p>
              <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-[0.2em] mt-1 block">
                {user ? roleLabels[user.rol] || user.rol.toUpperCase() : "SIN ACCESO"}
              </span>
            </div>
          </div>
          <button onClick={logout} className="p-2 rounded-lg bg-zinc-900 border border-white/[0.03] text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-all">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
