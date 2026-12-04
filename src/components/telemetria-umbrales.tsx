"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Gauge, Loader2, Save, AlertTriangle, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/api-config";

interface Maquina {
  id: number;
  nombre: string;
}

interface Lectura {
  maquina?: string;
  valor: number | string | null;
  unidad: string | null;
  lectura_at: string | null;
  fuera_de_rango: boolean | null;
  umbral: { minimo: number | null; maximo: number | null } | null;
}

interface Umbral {
  id?: number;
  maquina_id: number;
  maquina?: string;
  variable: string;
  minimo: number | null;
  maximo: number | null;
  activa: boolean | number;
}

/* Catálogo canónico: debe coincidir con TELEMETRIA_VARIABLES del API. */
const VARIABLES = [
  { key: "velocidad_rpm", label: "RPM Generador Curex", unidad: "rpm", decimales: 1 },
  { key: "temp_refrigerante", label: "Temp. Generador Curex", unidad: "°C", decimales: 1 },
  { key: "curex_kva", label: "kVA Curex", unidad: "kVA", decimales: 1 },
  { key: "curex_tension_ll", label: "Tensión L-L", unidad: "V", decimales: 1 },
  { key: "curex_tension_ln", label: "Tensión L-N", unidad: "V", decimales: 1 },
  { key: "curex_frecuencia", label: "Frecuencia", unidad: "Hz", decimales: 2 },
  { key: "curex_temp_galpon", label: "Temp. Galpón", unidad: "°C", decimales: 1 },
  { key: "temp_agua_helada", label: "Temp. Agua Helada", unidad: "°C", decimales: 1 },
];

type FormState = Record<string, { minimo: string; maximo: string; activa: boolean }>;

const formVacio = (): FormState =>
  VARIABLES.reduce((acc, v) => {
    acc[v.key] = { minimo: "", maximo: "", activa: false };
    return acc;
  }, {} as FormState);

export function TelemetriaUmbrales() {
  const [maquinas, setMaquinas] = useState<Maquina[]>([]);
  const [maquinaId, setMaquinaId] = useState<number | null>(null);
  const [lecturas, setLecturas] = useState<Record<string, Lectura>>({});
  const [form, setForm] = useState<FormState>(formVacio);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("curex_token")}`,
  });

  const cargar = useCallback(async (id: number | null) => {
    if (!id) {
      setLecturas({});
      setForm(formVacio());
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/telemetria?maquina_id=${id}`, {
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "No se pudo leer la telemetría");

      const variables: Record<string, Lectura> = json.data?.variables || {};
      setLecturas(variables);

      const umbrales: Umbral[] = json.data?.umbrales || [];
      const next = formVacio();
      for (const v of VARIABLES) {
        const u = umbrales.find((x) => x.variable === v.key);
        next[v.key] = {
          minimo: u?.minimo === null || u?.minimo === undefined ? "" : String(u.minimo),
          maximo: u?.maximo === null || u?.maximo === undefined ? "" : String(u.maximo),
          activa: !!u?.activa,
        };
      }
      setForm(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al conectar con el servidor");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/mantenimiento/telemetria`, { headers: authHeaders() });
        const json = await res.json();
        if (!json.success) throw new Error(json.error?.message || "No se pudieron cargar las máquinas");
        const lista: Maquina[] = json.data?.maquinas || [];
        setMaquinas(lista);
        if (lista.length) setMaquinaId(lista[0].id);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Error al conectar con el servidor");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (maquinaId) setLoading(true);
    cargar(maquinaId);
  }, [maquinaId, cargar]);

  const guardar = async (variable: string) => {
    if (!maquinaId) return;
    const v = form[variable];
    const min = v.minimo === "" ? null : Number(v.minimo);
    const max = v.maximo === "" ? null : Number(v.maximo);
    if (min !== null && max !== null && Number.isNaN(min) === false && Number.isNaN(max) === false && min > max) {
      toast.error("El mínimo no puede ser mayor que el máximo");
      return;
    }
    if (v.minimo !== "" && Number.isNaN(Number(v.minimo))) {
      toast.error("El mínimo no es numérico");
      return;
    }
    if (v.maximo !== "" && Number.isNaN(Number(v.maximo))) {
      toast.error("El máximo no es numérico");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/mantenimiento/umbrales`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          maquina_id: maquinaId,
          variable,
          minimo: min,
          maximo: max,
          activa: v.activa,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "No se pudo guardar el umbral");
      toast.success("Umbral guardado");
      await cargar(maquinaId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar el umbral");
    } finally {
      setSaving(false);
    }
  };

  const lecturaDe = (key: string) => lecturas[key] || null;

  const edadLectura = (iso: string | null) => {
    if (!iso) return null;
    const seg = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (Number.isNaN(seg)) return null;
    if (seg < 60) return `hace ${seg} s`;
    if (seg < 3600) return `hace ${Math.floor(seg / 60)} min`;
    return `hace ${Math.floor(seg / 3600)} h`;
  };

  return (
    <Card className="p-7 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Activity size={18} className="text-emerald-500" />
        </div>
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-foreground">
            Telemetría de máquinas y umbrales
          </h3>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
            Último valor recibido por variable (IGSA, Curex) y rango operativo que dispara la alerta en la TV
          </p>
        </div>
      </div>

      {maquinas.length === 0 && !loading ? (
        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-3">
          <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0" />
          <p className="text-[10px] text-amber-500/90 uppercase tracking-wider leading-relaxed">
            No hay máquinas registradas para Mantenimiento. Crea la máquina (por ejemplo <span className="font-mono font-black">VAMP255</span>)
            para poder recibir lecturas y configurar umbrales.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2 min-w-[220px]">
              <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Máquina</p>
              <select
                value={maquinaId ?? ""}
                onChange={(e) => setMaquinaId(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
              >
                {maquinas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 pb-2.5">
              <Radio size={13} className="text-muted-foreground" />
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                Ingesta Node-RED → <span className="font-mono">POST /api/public/mantenimiento/telemetria</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {VARIABLES.map((v) => {
              const lectura = lecturaDe(v.key);
              const estado = form[v.key];
              const alarma = !!lectura?.fuera_de_rango;
              return (
                <div
                  key={v.key}
                  className={cn(
                    "space-y-4 p-5 rounded-xl border",
                    alarma
                      ? "bg-red-500/5 border-red-500/30"
                      : "bg-muted/30 border-border"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                        <Gauge size={12} />
                        {v.label}
                      </p>
                      <p className="mt-1 text-2xl font-black text-foreground tabular-nums">
                        {lectura && lectura.valor !== null ? (
                          <>
                            {typeof lectura.valor === "string" && lectura.valor.trim() !== "" && !Number.isFinite(Number(lectura.valor.replace(',', '.')))
                              ? lectura.valor
                              : Number(lectura.valor).toFixed(v.decimales)}
                            <span className="text-xs font-black text-muted-foreground ml-1">{v.unidad}</span>
                          </>
                        ) : (
                          <span className="text-sm font-black uppercase text-muted-foreground">Sin lectura</span>
                        )}
                      </p>
                      <p className="mt-1 text-[9px] uppercase tracking-widest text-muted-foreground">
                        {lectura?.lectura_at ? (edadLectura(lectura.lectura_at) ?? "") : "Nunca recibido"}
                      </p>
                    </div>
                    {alarma ? (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-md bg-red-500/15 border border-red-500/30 text-[9px] font-black uppercase tracking-widest text-red-500">
                        <AlertTriangle size={11} />
                        Fuera de rango
                      </span>
                    ) : estado.activa ? (
                      <span className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[9px] font-black uppercase tracking-widest text-emerald-500">
                        Alerta activa
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                        Mínimo
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="sin mínimo"
                        value={estado.minimo}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, [v.key]: { ...f[v.key], minimo: e.target.value } }))
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                        Máximo
                      </label>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="sin máximo"
                        value={estado.maximo}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, [v.key]: { ...f[v.key], maximo: e.target.value } }))
                        }
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={estado.activa}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, [v.key]: { ...f[v.key], activa: e.target.checked } }))
                        }
                        className="w-4 h-4 accent-emerald-500"
                      />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">
                        Alerta en TV
                      </span>
                    </label>
                    <Button
                      size="sm"
                      onClick={() => guardar(v.key)}
                      disabled={saving}
                      className="text-[10px] font-black uppercase tracking-widest"
                    >
                      {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                      Guardar
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-muted/40 border border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider leading-relaxed">
              El sistema guarda solo el último valor de cada variable por máquina. Con la alerta activa, la TV muestra
              el número y la etiqueta en rojo cuando la lectura queda fuera del rango configurado.
            </p>
          </div>
        </>
      )}
    </Card>
  );
}

export default TelemetriaUmbrales;