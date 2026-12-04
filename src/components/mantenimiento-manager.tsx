"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Wrench,
  Plus,
  Trash2,
  Loader2,
  AlertTriangle,
  Info,
  Edit2,
  X,
  Filter,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/api-config";
import { useAuth } from "@/components/auth-provider";

interface Solicitud {
  id: number;
  codigo_ot: string | null;
  equipo: string;
  descripcion: string | null;
  tipo: "correctivo" | "preventivo" | "predictivo";
  prioridad: "baja" | "media" | "alta" | "critica";
  estado: "abierta" | "en_progreso" | "en_espera" | "cerrada";
  reportada_por: string | null;
  tecnico_id: number | null;
  tecnico_nombre?: string | null;
  fecha_reporte: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  horas_detencion: number;
}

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
}

const TIPOS = ["correctivo", "preventivo", "predictivo"] as const;
const PRIORIDADES = ["baja", "media", "alta", "critica"] as const;
const ESTADOS = ["abierta", "en_progreso", "en_espera", "cerrada"] as const;

interface Tecnico {
  id: number;
  nombre: string;
  activo: number;
}

const ESTADO_LABEL: Record<string, string> = {
  abierta: "ABIERTA",
  en_progreso: "EN PROGRESO",
  en_espera: "EN ESPERA",
  cerrada: "CERRADA",
};

const selectClass =
  "w-full bg-background dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 h-10 rounded-lg px-3 text-xs text-foreground dark:text-white focus:outline-none focus:ring-brand/50 appearance-none cursor-pointer";

const emptyForm = {
  codigo_ot: "",
  equipo: "",
  descripcion: "",
  tipo: "correctivo" as Solicitud["tipo"],
  prioridad: "media" as Solicitud["prioridad"],
  estado: "abierta" as Solicitud["estado"],
  tecnico_id: "",
  fecha_reporte: new Date().toISOString().slice(0, 10),
  horas_detencion: "0",
};

export function MantenimientoManager({ vista = "todo" }: { vista?: "todo" | "exclusiones" }) {
  const { canEdit, user } = useAuth();

  const [rows, setRows] = useState<Solicitud[]>([]);
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [filtros, setFiltros] = useState({ desde: "", hasta: "" });
  const [applied, setApplied] = useState({ desde: "", hasta: "" });

  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("curex_token")}`,
  });

  const jsonHeaders = () => ({
    "Content-Type": "application/json",
    ...authHeaders(),
  });

  const fetchListado = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (applied.desde) params.set("desde", applied.desde);
      if (applied.hasta) params.set("hasta", applied.hasta);
      const qs = params.toString();
      const res = await fetch(`${API_BASE_URL}/mantenimiento${qs ? `?${qs}` : ""}`, { headers: authHeaders() });
      const json = await res.json();
      setRows(json.success ? json.data : []);
    } catch {
      toast.error("Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied]);

  const fetchResumen = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/resumen`, { headers: authHeaders() });
      const json = await res.json();
      if (json.success) setBundle(json.data);
    } catch {
      /* el resumen es informativo: no bloquea la tabla */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchListado();
  }, [fetchListado]);

  useEffect(() => {
    fetchResumen();
  }, [fetchResumen]);

  const fetchTecnicos = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos`, { headers: authHeaders() });
      const json = await res.json();
      if (json.success) setTecnicos(json.data);
    } catch {
      /* silencioso */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchTecnicos();
  }, [fetchTecnicos]);

  const refresh = () => {
    setLoading(true);
    fetchListado();
    fetchResumen();
  };

  const openCreate = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setIsFormOpen(true);
  };

  const openEdit = (s: Solicitud) => {
    setFormData({
      codigo_ot: s.codigo_ot || "",
      equipo: s.equipo || "",
      descripcion: s.descripcion || "",
      tipo: s.tipo,
      prioridad: s.prioridad,
      estado: s.estado,
      tecnico_id: s.tecnico_id ? String(s.tecnico_id) : "",
      fecha_reporte: s.fecha_reporte ? s.fecha_reporte.slice(0, 10) : "",
      horas_detencion: String(s.horas_detencion ?? 0),
    });
    setEditingId(s.id);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.equipo.trim()) return toast.error("El equipo es obligatorio");
    setSaving(true);
    try {
      const payload = {
        ...formData,
        codigo_ot: formData.codigo_ot.trim() || null,
        descripcion: formData.descripcion || null,
        tecnico_id: formData.tecnico_id ? Number(formData.tecnico_id) : null,
        horas_detencion: Number(formData.horas_detencion) || 0,
        fecha_reporte: formData.fecha_reporte || new Date().toISOString().slice(0, 10),
      };
      const res = await fetch(
        editingId ? `${API_BASE_URL}/mantenimiento/${editingId}` : `${API_BASE_URL}/mantenimiento`,
        {
          method: editingId ? "PUT" : "POST",
          headers: jsonHeaders(),
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        return toast.error(json?.error?.message || json?.message || "No se pudo guardar");
      }
      toast.success(editingId ? "Orden actualizada" : "Orden registrada");
      setIsFormOpen(false);
      setEditingId(null);
      refresh();
    } catch {
      toast.error("Error en la operación");
    } finally {
      setSaving(false);
    }
  };

  const handleCerrar = async (s: Solicitud) => {
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/${s.id}`, {
        method: "PUT",
        headers: jsonHeaders(),
        body: JSON.stringify({ estado: "cerrada" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error("No se pudo cerrar la OT");
      toast.success(`OT ${s.codigo_ot || `#${s.id}`} cerrada`);
      refresh();
    } catch {
      toast.error("Error al cerrar la OT");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/${deleteId}`, { method: "DELETE", headers: authHeaders() });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error("No se pudo eliminar");
      toast.success("Registro eliminado");
      setIsDeleteOpen(false);
      setDeleteId(null);
      refresh();
    } catch {
      toast.error("Error al eliminar");
    }
  };

  const kpis = bundle?.kpis;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* ════════ HEADER ════════ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-zinc-950 p-8 rounded-2xl border border-zinc-200 dark:border-white/[0.05] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 blur-[100px] -mr-32 -mt-32 rounded-full" />
        <div className="flex items-center gap-6 relative z-10">
          <div className="w-14 h-14 bg-brand flex items-center justify-center text-white rounded-2xl shadow-xl shadow-brand/20">
            <Wrench size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">
              {vista === "exclusiones" ? "Ajustes" : "Mantenimiento"}
            </h2>
            <p className="text-[9px] font-black text-brand uppercase tracking-[0.4em] mt-2">
              Solicitudes // Órdenes de trabajo
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 relative z-10">
          <Button
            variant="outline"
            onClick={refresh}
            className="h-12 px-5 rounded-xl font-black uppercase tracking-widest text-[10px]"
          >
            <RefreshCw size={16} className="mr-2" />
            Actualizar
          </Button>
          {canEdit && vista === "todo" && (
            <Button onClick={openCreate} className="h-12 px-8 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-all">
              <Plus size={16} className="mr-2" />
              Nueva OT
            </Button>
          )}
        </div>
      </div>

      {vista === "todo" && (
        <>
      {/* ════════ KPIs ════════ */}
      {kpis && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <KpiCell label="Abiertas" value={kpis.ot_abiertas} tone="brand" />
          <KpiCell label="En progreso" value={kpis.ot_progreso} tone="info" />
          <KpiCell label="En espera" value={kpis.ot_espera} tone="warn" />
          <KpiCell label="Cerradas (mes)" value={kpis.ot_cerradas_hoy} tone="ok" />
          <KpiCell label="Horas detención" value={kpis.horas_detencion_mes} suffix="h" tone="brand" />
          <KpiCell label="% Preventivo" value={bundle?.ratio_preventivo_correctivo.pct_preventivo ?? 0} suffix="%" tone="info" />
        </div>
      )}

      {/* ════════ FILTROS ════════ */}
      <Card className="p-5 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground">
            <Filter size={12} /> Filtros
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Desde</label>
              <Input
                type="date"
                className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-10 text-xs"
                value={filtros.desde}
                onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setApplied(filtros);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Hasta</label>
              <Input
                type="date"
                className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-10 text-xs"
                value={filtros.hasta}
                onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setApplied(filtros);
                }}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setApplied(filtros)} className="h-10 px-6 rounded-lg bg-brand text-white font-black uppercase tracking-widest text-[10px]">
              Aplicar
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                const cleared = { desde: "", hasta: "" };
                setFiltros(cleared);
                setApplied(cleared);
              }}
              className="h-10 px-4 rounded-lg font-black uppercase tracking-widest text-[10px] text-muted-foreground"
            >
              <X size={14} />
            </Button>
          </div>
        </div>
      </Card>

      {/* ════════ TABLA ════════ */}
      <Card className="overflow-hidden bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 gap-5">
            <div className="w-14 h-14 border-4 border-brand/20 border-t-brand rounded-full animate-spin" />
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.4em]">Sincronizando...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="py-28 text-center space-y-5">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto">
              <Info size={32} className="text-muted-foreground" />
            </div>
            <p className="text-xs font-black text-muted-foreground uppercase tracking-[0.3em]">
              No hay órdenes con estos filtros
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-white/[0.05]">
                  {["OT", "Equipo", "Descripción", "Tipo", "Prioridad", "Estado", "Técnico", "Reportada", "Acciones"].map((h) => (
                    <th key={h} className="px-4 py-4 text-[9px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="border-b border-zinc-100 dark:border-white/[0.03] hover:bg-brand/[0.04] transition-colors">
                    <td className="px-4 py-3 font-mono text-[11px] font-bold text-foreground whitespace-nowrap">
                      {s.codigo_ot || `#${s.id}`}
                    </td>
                    <td className="px-4 py-3 text-[11px] font-black uppercase tracking-wide text-foreground whitespace-nowrap">
                      {s.equipo}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-muted-foreground max-w-[280px] truncate">
                      {s.descripcion || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{s.tipo}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={s.prioridad === "critica" ? "danger" : s.prioridad === "alta" ? "warn" : s.prioridad === "media" ? "info" : "neutral"}>
                        {s.prioridad}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={s.estado === "cerrada" ? "ok" : s.estado === "en_progreso" ? "info" : s.estado === "en_espera" ? "warn" : "neutral"}>
                        {ESTADO_LABEL[s.estado]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap">
                      {s.tecnico_nombre ? (
                        <span className="text-foreground">{s.tecnico_nombre}</span>
                      ) : (
                        <span className="text-muted-foreground/50">Sin asignar</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[10px] text-muted-foreground whitespace-nowrap">
                      <div>{s.fecha_reporte ? s.fecha_reporte.slice(0, 10) : "—"}</div>
                      <div className="opacity-60">{s.reportada_por || "—"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {canEdit && s.estado !== "cerrada" && (
                          <Button variant="ghost" size="icon" title="Marcar como hecha" onClick={() => handleCerrar(s)} className="w-9 h-9 rounded-lg text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10">
                            <CheckCircle2 size={15} />
                          </Button>
                        )}
                        {canEdit && (
                          <Button variant="ghost" size="icon" onClick={() => openEdit(s)} className="w-9 h-9 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10">
                            <Edit2 size={15} />
                          </Button>
                        )}
                        {canEdit && user?.rol !== "visor" && (
                          <Button variant="ghost" size="icon" onClick={() => { setDeleteId(s.id); setIsDeleteOpen(true); }} className="w-9 h-9 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10">
                            <Trash2 size={15} />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
        </>
      )}

      {/* ════════ FORMULARIO ════════ */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-8 bg-white dark:bg-zinc-950 border border-brand/20 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase tracking-tighter text-foreground">
              {editingId ? "Editar orden" : "Nueva orden de trabajo"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground uppercase tracking-wider">
              Los cambios se reflejan de inmediato en las TVs de mantenimiento
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Field label="Código OT">
                <Input
                  className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-11 font-mono"
                  placeholder="Automático si se deja vacío"
                  value={formData.codigo_ot}
                  onChange={(e) => setFormData({ ...formData, codigo_ot: e.target.value.toUpperCase() })}
                />
              </Field>
              <Field label="Equipo *">
                <Input
                  className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-11"
                  value={formData.equipo}
                  onChange={(e) => setFormData({ ...formData, equipo: e.target.value.toUpperCase() })}
                />
              </Field>
            </div>

            <Field label="Descripción">
              <Textarea
                className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 min-h-[90px]"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Field label="Tipo">
                <select className={selectClass} value={formData.tipo} onChange={(e) => setFormData({ ...formData, tipo: e.target.value as Solicitud["tipo"] })}>
                  {TIPOS.map((t) => (
                    <option key={t} value={t}>{t.toUpperCase()}</option>
                  ))}
                </select>
              </Field>
              <Field label="Prioridad">
                <select className={selectClass} value={formData.prioridad} onChange={(e) => setFormData({ ...formData, prioridad: e.target.value as Solicitud["prioridad"] })}>
                  {PRIORIDADES.map((p) => (
                    <option key={p} value={p}>{p.toUpperCase()}</option>
                  ))}
                </select>
              </Field>
              <Field label="Estado">
                <select className={selectClass} value={formData.estado} onChange={(e) => setFormData({ ...formData, estado: e.target.value as Solicitud["estado"] })}>
                  {ESTADOS.map((e) => (
                    <option key={e} value={e}>{ESTADO_LABEL[e]}</option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Field label="Técnico asignado">
                <select
                  className={selectClass}
                  value={formData.tecnico_id}
                  onChange={(e) => setFormData({ ...formData, tecnico_id: e.target.value })}
                >
                  <option value="">Sin asignar</option>
                  {tecnicos
                    .filter((t) => t.activo || String(t.id) === formData.tecnico_id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                        {t.activo ? "" : " (inactivo)"}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Horas de detención">
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-11"
                  value={formData.horas_detencion}
                  onChange={(e) => setFormData({ ...formData, horas_detencion: e.target.value })}
                />
              </Field>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-white/5">
              <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)} className="h-12 px-6 rounded-xl font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="h-12 px-10 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-[10px]">
                {saving ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Wrench size={16} className="mr-2" />}
                {editingId ? "Guardar cambios" : "Registrar OT"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ════════ CONFIRMAR ELIMINACIÓN ════════ */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="max-w-md p-8 bg-white dark:bg-zinc-950 border border-red-500/20 rounded-2xl">
          <DialogHeader className="space-y-4">
            <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl flex items-center justify-center">
              <AlertTriangle size={26} strokeWidth={2.5} />
            </div>
            <DialogTitle className="text-xl font-black uppercase tracking-tighter text-foreground">
              ¿Eliminar la orden?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              El registro se eliminará de forma permanente y dejará de aparecer en las TVs.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-6 mt-2 border-t border-zinc-200 dark:border-white/5">
            <Button variant="ghost" onClick={() => setIsDeleteOpen(false)} className="h-11 px-5 rounded-xl font-black uppercase tracking-widest text-[10px] text-muted-foreground">
              Abortar
            </Button>
            <Button onClick={handleDelete} className="h-11 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-widest text-[10px]">
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{label}</label>
      {children}
    </div>
  );
}

const badgeTones: Record<string, string> = {
  neutral: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
  info: "text-sky-500 bg-sky-500/10 border-sky-500/20",
  ok: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
  warn: "text-amber-500 bg-amber-500/10 border-amber-500/20",
  danger: "text-red-500 bg-red-500/10 border-red-500/20",
  brand: "text-brand bg-brand/10 border-brand/20",
};

function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: keyof typeof badgeTones }) {
  return (
    <span className={cn("inline-block px-2.5 py-1 rounded-md border text-[9px] font-black uppercase tracking-widest", badgeTones[tone])}>
      {children}
    </span>
  );
}

const kpiTones: Record<string, string> = {
  brand: "text-brand",
  info: "text-sky-500",
  warn: "text-amber-500",
  ok: "text-emerald-500",
};

function KpiCell({ label, value, suffix, tone = "brand" }: { label: string; value: number; suffix?: string; tone?: keyof typeof kpiTones }) {
  return (
    <div className="bg-white dark:bg-zinc-900/40 border border-zinc-200 dark:border-white/[0.05] rounded-xl p-4">
      <p className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground truncate">{label}</p>
      <p className={cn("text-2xl font-black tabular-nums mt-1", kpiTones[tone])}>
        {Number(value ?? 0).toLocaleString("es-ES")}
        {suffix ? <span className="text-xs ml-1 opacity-70">{suffix}</span> : null}
      </p>
    </div>
  );
}
