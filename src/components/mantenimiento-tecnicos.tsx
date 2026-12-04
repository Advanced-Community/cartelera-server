"use client";

import { useCallback, useEffect, useState } from "react";
import {
  HardHat,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  RefreshCw,
  UserCheck,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/api-config";
import { useAuth } from "@/components/auth-provider";

interface Tecnico {
  id: number;
  nombre: string;
  activo: number;
}

export function MantenimientoTecnicos() {
  const { canEdit } = useAuth();

  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [nuevo, setNuevo] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("curex_token")}`,
  });

  const fetchTecnicos = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos`, { headers: authHeaders() });
      const json = await res.json();
      setTecnicos(json.success ? json.data : []);
    } catch {
      toast.error("Error al cargar los técnicos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTecnicos();
  }, [fetchTecnicos]);

  const handleAdd = async () => {
    const nombre = nuevo.trim();
    if (!nombre) return toast.error("Ingrese el nombre del técnico");
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ nombre }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error(json?.error?.message || "No se pudo registrar");
      toast.success(json.data?.reactivado ? "Técnico reactivado" : "Técnico agregado");
      setNuevo("");
      fetchTecnicos();
    } catch {
      toast.error("Error al registrar el técnico");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (t: Tecnico) => {
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos/${t.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ activo: !t.activo }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error("No se pudo actualizar");
      fetchTecnicos();
    } catch {
      toast.error("Error al actualizar");
    }
  };

  const startEdit = (t: Tecnico) => {
    setEditingId(t.id);
    setEditingValue(t.nombre);
  };

  const handleSaveEdit = async () => {
    if (editingId === null) return;
    const nombre = editingValue.trim();
    if (!nombre) return toast.error("El nombre no puede estar vacío");
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ nombre }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error("No se pudo actualizar");
      toast.success("Técnico actualizado");
      setEditingId(null);
      setEditingValue("");
      fetchTecnicos();
    } catch {
      toast.error("Error al actualizar");
    }
  };

  const handleDelete = async (t: Tecnico) => {
    if (!confirm(`¿Eliminar al técnico "${t.nombre}"? Las OTs asignadas quedarán sin técnico.`)) return;
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/tecnicos/${t.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok || !json.success) return toast.error("No se pudo eliminar");
      toast.success("Técnico eliminado");
      fetchTecnicos();
    } catch {
      toast.error("Error al eliminar");
    }
  };

  return (
    <Card className="p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
          <HardHat size={18} className="text-sky-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Técnicos encargados</h3>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
            Lista editable para asignar órdenes de trabajo
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setLoading(true);
            fetchTecnicos();
          }}
          className="h-9 px-4 rounded-lg font-black uppercase tracking-widest text-[10px]"
        >
          <RefreshCw size={14} className="mr-2" />
          Actualizar
        </Button>
      </div>

      {canEdit && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            placeholder="Nombre del técnico"
            className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-10 text-xs"
            value={nuevo}
            onChange={(e) => setNuevo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAdd();
            }}
          />
          <Button
            onClick={handleAdd}
            disabled={saving}
            className="h-10 px-6 rounded-lg bg-brand text-white font-black uppercase tracking-widest text-[10px]"
          >
            {saving ? <Loader2 size={14} className="mr-2 animate-spin" /> : <Plus size={14} className="mr-2" />}
            Agregar
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 size={22} className="animate-spin text-brand" />
        </div>
      ) : tecnicos.length === 0 ? (
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider py-4 text-center">
          Aún no hay técnicos registrados
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tecnicos.map((t) => (
            <div
              key={t.id}
              className={cn(
                "flex items-center gap-2 rounded-xl border p-3 transition-colors",
                t.activo
                  ? "bg-muted/40 border-border"
                  : "bg-muted/20 border-dashed border-border opacity-60"
              )}
            >
              {editingId === t.id ? (
                <>
                  <Input
                    autoFocus
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveEdit();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="h-9 text-xs"
                  />
                  <Button variant="ghost" size="icon" onClick={handleSaveEdit} className="w-8 h-8 text-emerald-500">
                    <Check size={15} />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} className="w-8 h-8 text-muted-foreground">
                    <X size={15} />
                  </Button>
                </>
              ) : (
                <>
                  <span className={cn("flex-1 min-w-0 text-xs font-black uppercase tracking-wide truncate", t.activo ? "text-foreground" : "text-muted-foreground line-through")}>
                    {t.nombre}
                  </span>
                  <span
                    className={cn(
                      "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded shrink-0",
                      t.activo ? "bg-emerald-500/10 text-emerald-500" : "bg-zinc-500/10 text-zinc-500"
                    )}
                  >
                    {t.activo ? "Activo" : "Inactivo"}
                  </span>
                  {canEdit && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggle(t)}
                        title={t.activo ? "Desactivar" : "Activar"}
                        className="w-8 h-8 text-muted-foreground hover:text-amber-500"
                      >
                        {t.activo ? <UserX size={15} /> : <UserCheck size={15} />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => startEdit(t)} className="w-8 h-8 text-muted-foreground hover:text-brand">
                        <Edit2 size={15} />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(t)} className="w-8 h-8 text-muted-foreground hover:text-red-500">
                        <Trash2 size={15} />
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
