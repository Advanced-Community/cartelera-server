"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Plus,
  Trash2,
  Monitor,
  Save,
  Loader2,
  ChevronUp,
  ChevronDown,
  Eye,
  Layers,
  Wand2,
  GripVertical,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/api-config";
import { useAuth } from "@/components/auth-provider";

interface WidgetDef {
  key: string;
  label: string;
  descripcion: string;
  tipo: "count" | "ratio" | "ranking" | "lista" | "serie";
  formatos: string[];
  unidad?: string;
  grupo?: string;
}

interface LayoutDef {
  key: string;
  label: string;
  descripcion: string;
  slots: { span?: number; size?: string }[];
}

interface WidgetSlot {
  key: string;
  formato: string;
  meta?: number;
  order?: number;
  size?: string;
  animacion?: string;
  tipo?: string;
  label?: string;
  unidad?: string;
  icono?: string;
  umbrales?: unknown;
}

interface ScreenDef {
  id: string;
  label: string;
  layout: string;
  theme?: string;
  code?: string;
  widgets: WidgetSlot[];
}

interface SlidesConfig {
  screens: ScreenDef[];
  variables?: Record<string, unknown>;
  config_version?: number;
  complemento?: unknown;
  slide_duration_ms?: number;
}

interface TvRow {
  id: number;
  uid: string;
  departamento: string;
  informacion: string | null;
  ip_address: string | null;
  estado_conexion: string;
  empresa_id: number;
  maquina_id: number | null;
  slides_config: unknown;
  slide_duration_ms: number;
}

const EMPRESA_MANTENIMIENTO = 3;
const TEMPLATE_SCOPE = "__template__";
const DEFAULT_DURATION_SEC = 16;

const FORMAT_LABELS: Record<string, string> = {
  "big-number": "Número grande",
  card: "Tarjeta",
  gauge: "Medidor",
  arc: "Arco / medidor",
  rail: "Riel de rango",
  barra: "Barra de progreso",
  semaforo: "Semáforo",
  segments: "Segmentos",
  tank: "Tanque / nivel",
  ratio: "Anillo de proporción",
  contador: "Contador",
  readout: "Lectura simple",
  donut: "Donut",
  bar: "Barras",
  table: "Tabla",
  line: "Línea",
};

const selectClass =
  "w-full bg-background dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 h-10 rounded-lg px-3 text-xs text-foreground dark:text-white focus:outline-none focus:ring-brand/50 appearance-none cursor-pointer";

function parseConfig(raw: unknown): SlidesConfig | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as SlidesConfig;
    } catch {
      return null;
    }
  }
  return raw as SlidesConfig;
}

function makeId(index: number) {
  return `screen-${Date.now().toString(36)}-${index}`;
}

export function TvContentEditor() {
  const { user } = useAuth();
  const isAdmin = user?.rol === "admin";

  const [tvs, setTvs] = useState<TvRow[]>([]);
  const [catalogo, setCatalogo] = useState<{ widgets: WidgetDef[]; layouts: LayoutDef[] } | null>(null);
  const [scope, setScope] = useState<string>(TEMPLATE_SCOPE);
  const [config, setConfig] = useState<SlidesConfig>({ screens: [] });
  const [durationSec, setDurationSec] = useState<number>(DEFAULT_DURATION_SEC);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const authHeaders = useCallback(
    () => ({ Authorization: `Bearer ${localStorage.getItem("curex_token")}` }),
    []
  );

  const jsonHeaders = useCallback(
    () => ({ "Content-Type": "application/json", ...authHeaders() }),
    [authHeaders]
  );

  const selectedTv = useMemo(
    () => (scope === TEMPLATE_SCOPE ? null : tvs.find((t) => String(t.id) === scope) || null),
    [scope, tvs]
  );

  /* ── Carga inicial ── */
  useEffect(() => {
    const boot = async () => {
      setLoading(true);
      try {
        const [tvRes, catRes] = await Promise.all([
          fetch(`${API_BASE_URL}/tv`, { headers: authHeaders() }),
          fetch(`${API_BASE_URL}/catalogos/widgets?empresa_id=${EMPRESA_MANTENIMIENTO}`, { headers: authHeaders() }),
        ]);
        const tvJson = await tvRes.json();
        const catJson = await catRes.json();
        setTvs(tvJson.success ? tvJson.data : []);
        if (catJson.success) setCatalogo(catJson.data);
      } catch {
        toast.error("Error al cargar el catálogo de indicadores");
      } finally {
        setLoading(false);
      }
    };
    boot();
  }, [authHeaders]);

  /* ── Carga del contenido del scope seleccionado ── */
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (scope === TEMPLATE_SCOPE) {
        try {
          const res = await fetch(
            `${API_BASE_URL}/mantenimiento/empresa-template?empresa_id=${EMPRESA_MANTENIMIENTO}`,
            { headers: authHeaders() }
          );
          const json = await res.json();
          if (cancelled) return;
          setConfig(parseConfig(json?.data?.slides_template) || { screens: [] });
          setDurationSec(DEFAULT_DURATION_SEC);
        } catch {
          if (!cancelled) setConfig({ screens: [] });
        }
      } else {
        const tv = tvs.find((t) => String(t.id) === scope);
        if (tv) {
          setConfig(parseConfig(tv.slides_config) || { screens: [] });
          setDurationSec(Math.round((tv.slide_duration_ms || DEFAULT_DURATION_SEC * 1000) / 1000));
        }
      }
      if (!cancelled) setDirty(false);
    };
    if (!loading) load();
    return () => {
      cancelled = true;
    };
  }, [scope, tvs, loading, authHeaders]);

  /* ── Mutaciones locales ── */
  const mutate = (next: SlidesConfig) => {
    setConfig(next);
    setDirty(true);
  };

  const addScreen = () => {
    const layout = catalogo?.layouts?.[1]?.key || "grid2";
    mutate({
      ...config,
      screens: [
        ...config.screens,
        { id: makeId(config.screens.length), label: `PANTALLA ${config.screens.length + 1}`, layout, widgets: [] },
      ],
    });
  };

  const removeScreen = (screenId: string) => {
    mutate({ ...config, screens: config.screens.filter((s) => s.id !== screenId) });
  };

  const updateScreen = (screenId: string, patch: Partial<ScreenDef>) => {
    mutate({
      ...config,
      screens: config.screens.map((s) => (s.id === screenId ? { ...s, ...patch } : s)),
    });
  };

  const moveScreen = (index: number, delta: number) => {
    const next = [...config.screens];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    mutate({ ...config, screens: next });
  };

  const addWidget = (screenId: string, widgetKey: string) => {
    if (!widgetKey) return;
    const def = catalogo?.widgets.find((w) => w.key === widgetKey);
    if (!def) return;
    const screen = config.screens.find((s) => s.id === screenId);
    if (!screen) return;
    if (screen.widgets.some((w) => w.key === widgetKey)) {
      return toast.error("Ese indicador ya está en la pantalla");
    }
    const slots = catalogo?.layouts.find((l) => l.key === screen.layout)?.slots?.length ?? 4;
    if (screen.widgets.length >= slots) {
      return toast.error(`El layout "${screen.layout}" admite ${slots} indicadores`);
    }
    updateScreen(screenId, {
      widgets: [...screen.widgets, { key: widgetKey, formato: def.formatos[0] }],
    });
  };

  const updateWidget = (screenId: string, widgetKey: string, patch: Partial<WidgetSlot>) => {
    const screen = config.screens.find((s) => s.id === screenId);
    if (!screen) return;
    updateScreen(screenId, {
      widgets: screen.widgets.map((w) => (w.key === widgetKey ? { ...w, ...patch } : w)),
    });
  };

  const removeWidget = (screenId: string, widgetKey: string) => {
    const screen = config.screens.find((s) => s.id === screenId);
    if (!screen) return;
    updateScreen(screenId, { widgets: screen.widgets.filter((w) => w.key !== widgetKey) });
  };

  /* ── Guardado ── */
  const handleSave = async () => {
    setSaving(true);
    try {
      if (scope === TEMPLATE_SCOPE) {
        if (!isAdmin) return toast.error("Solo un administrador puede editar la plantilla general");
        const res = await fetch(`${API_BASE_URL}/mantenimiento/empresa-template`, {
          method: "PUT",
          headers: jsonHeaders(),
          body: JSON.stringify({
            empresa_id: EMPRESA_MANTENIMIENTO,
            slides_template: { ...config, slide_duration_ms: durationSec * 1000 },
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) return toast.error("No se pudo guardar la plantilla");
        toast.success("Plantilla de la empresa guardada");
      } else {
        if (!selectedTv) return;
        const res = await fetch(`${API_BASE_URL}/tv/${selectedTv.id}`, {
          method: "PUT",
          headers: jsonHeaders(),
          body: JSON.stringify({
            departamento: selectedTv.departamento,
            informacion: selectedTv.informacion,
            ip_address: selectedTv.ip_address,
            estado_conexion: selectedTv.estado_conexion,
            maquina_id: selectedTv.maquina_id,
            empresa_id: selectedTv.empresa_id,
            slides_config: { ...config },
            slide_duration_ms: durationSec * 1000,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) return toast.error("No se pudo guardar la TV");
        toast.success(`Configuración enviada a ${selectedTv.uid}`);
        // Refresca para traer el JSON ya normalizado desde MySQL
        const refreshRes = await fetch(`${API_BASE_URL}/tv`, { headers: authHeaders() });
        const refreshJson = await refreshRes.json();
        if (refreshJson.success) setTvs(refreshJson.data);
      }
      setDirty(false);
    } catch {
      toast.error("Error al guardar la configuración");
    } finally {
      setSaving(false);
    }
  };

  const widgetDef = (key: string) => catalogo?.widgets.find((w) => w.key === key);
  const layoutDef = (key: string) => catalogo?.layouts.find((l) => l.key === key);

  const previewUrl = selectedTv
    ? `http://${typeof window !== "undefined" ? window.location.hostname : "localhost"}:5173/?preview_uid=${selectedTv.uid}&empresa_id=${selectedTv.empresa_id}`
    : null;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-6">
        <div className="w-16 h-16 border-4 border-brand/20 border-t-brand rounded-full animate-spin" />
        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.5em]">Cargando catálogo...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      {/* ════════ HEADER ════════ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-zinc-950 p-8 rounded-2xl border border-zinc-200 dark:border-white/[0.05] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 blur-[100px] -mr-32 -mt-32 rounded-full" />
        <div className="flex items-center gap-6 relative z-10">
          <div className="w-14 h-14 bg-brand flex items-center justify-center text-white rounded-2xl shadow-xl shadow-brand/20">
            <LayoutDashboard size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase leading-none">
              Contenido de TVs
            </h2>
            <p className="text-[9px] font-black text-brand uppercase tracking-[0.4em] mt-2">
              Indicadores // Formato // Layout
            </p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="h-12 px-8 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-all disabled:opacity-40 disabled:hover:scale-100 relative z-10"
        >
          {saving ? <Loader2 size={16} className="mr-2 animate-spin" /> : <Save size={16} className="mr-2" />}
          {dirty ? "Guardar y enviar" : "Sin cambios"}
        </Button>
      </div>

      {/* ════════ SELECTOR DE DESTINO + DURACIÓN ════════ */}
      <Card className="p-6 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1.5 lg:col-span-2">
            <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Monitor size={12} /> Configurar
            </label>
            <select className={selectClass} value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value={TEMPLATE_SCOPE}>PLANTILLA GENERAL (todas las TVs sin config propia)</option>
              {tvs.map((tv) => (
                <option key={tv.id} value={String(tv.id)}>
                  TV: {tv.uid} — {tv.departamento} ({tv.informacion || "sin notas"})
                </option>
              ))}
            </select>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider flex items-start gap-1.5 pt-1">
              <Info size={11} className="mt-px shrink-0" />
              {scope === TEMPLATE_SCOPE
                ? "La plantilla aplica a cualquier TV de esta empresa que no tenga configuración propia."
                : "Esta configuración tiene prioridad sobre la plantilla general de la empresa."}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Layers size={12} /> Duración por pantalla
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={5}
                max={60}
                step={1}
                value={durationSec}
                onChange={(e) => {
                  setDurationSec(Number(e.target.value));
                  setDirty(true);
                }}
                className="flex-1 accent-brand"
              />
              <span className="font-mono text-sm font-black text-foreground w-14 text-right">{durationSec}s</span>
            </div>
          </div>
        </div>
      </Card>

      {/* ════════ PANTALLAS ════════ */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="h-2 w-2 rounded-full animate-pulse bg-brand" />
            <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-foreground">
              Pantallas ({config.screens.length})
            </h3>
          </div>
          <Button
            onClick={addScreen}
            className="h-10 px-6 rounded-lg bg-brand text-white font-black uppercase tracking-widest text-[10px]"
          >
            <Plus size={14} className="mr-2" />
            Nueva pantalla
          </Button>
        </div>

        {config.screens.length === 0 ? (
          <Card className="py-24 text-center space-y-5 bg-white dark:bg-zinc-900/40 border-dashed border-zinc-200 dark:border-white/[0.08] rounded-2xl">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto">
              <Wand2 size={30} className="text-muted-foreground" />
            </div>
            <p className="text-xs font-black text-muted-foreground uppercase tracking-[0.3em]">
              Sin pantallas: la TV seguirá usando su contenido anterior
            </p>
            <Button onClick={() => addScreen()} className="h-11 px-8 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-[10px]">
              <Plus size={14} className="mr-2" />
              Crear la primera pantalla
            </Button>
          </Card>
        ) : (
          config.screens.map((screen, index) => {
            const layout = layoutDef(screen.layout);
            const available = (catalogo?.widgets || []).filter(
              (w) => !screen.widgets.some((sw) => sw.key === w.key)
            );
            return (
              <Card key={screen.id} className="p-6 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <GripVertical size={16} />
                    <span className="font-mono text-xs font-black">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <Input
                    className="bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 h-11 text-sm font-black uppercase tracking-wide flex-1"
                    value={screen.label}
                    onChange={(e) => updateScreen(screen.id, { label: e.target.value })}
                  />
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => moveScreen(index, -1)} className="w-10 h-10 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10">
                      <ChevronUp size={16} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => moveScreen(index, 1)} className="w-10 h-10 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10">
                      <ChevronDown size={16} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => removeScreen(screen.id)} className="w-10 h-10 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10">
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* Layout + wireframe */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Layout</label>
                      <select
                        className={selectClass}
                        value={screen.layout}
                        onChange={(e) => updateScreen(screen.id, { layout: e.target.value })}
                      >
                        {(catalogo?.layouts || []).map((l) => (
                          <option key={l.key} value={l.key}>
                            {l.label} — {l.descripcion}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="rounded-xl border border-brand/20 bg-brand/[0.03] p-3">
                      <p className="text-[8px] font-black uppercase tracking-[0.25em] text-brand mb-2 flex items-center gap-1.5">
                        <Eye size={10} /> Esquema
                      </p>
                      <LayoutWireframe layout={screen.layout} widgets={screen.widgets} labelFor={(k) => widgetDef(k)?.label || k} />
                    </div>
                  </div>

                  {/* Widgets */}
                  <div className="lg:col-span-3 space-y-3">
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                      Indicadores ({screen.widgets.length}/{layout?.slots?.length ?? "—"})
                    </p>

                    {screen.widgets.length === 0 ? (
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider py-4">
                        Sin indicadores en esta pantalla
                      </p>
                    ) : (
                      screen.widgets.map((w) => {
                        const def = widgetDef(w.key);
                        if (!def) return null;
                        return (
                          <div
                            key={w.key}
                            className="grid grid-cols-12 gap-2 items-center p-3 rounded-xl border border-zinc-200 dark:border-white/[0.05] bg-zinc-50/50 dark:bg-white/[0.02]"
                          >
                            <div className="col-span-12 sm:col-span-4 min-w-0">
                              <p className="text-[11px] font-black uppercase tracking-wide text-foreground truncate">
                                {def.label}
                              </p>
                              <p className="text-[9px] text-muted-foreground truncate">{def.descripcion}</p>
                            </div>
                            <div className="col-span-8 sm:col-span-4">
                              <select
                                className={cn(selectClass, "h-9")}
                                value={w.formato}
                                onChange={(e) => updateWidget(screen.id, w.key, { formato: e.target.value })}
                              >
                                {def.formatos.map((f) => (
                                  <option key={f} value={f}>
                                    {FORMAT_LABELS[f] || f}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="col-span-3 sm:col-span-3">
                              {w.formato === "gauge" ? (
                                <Input
                                  type="number"
                                  min={0}
                                  placeholder="Meta"
                                  className="bg-background dark:bg-zinc-950 border-zinc-200 dark:border-white/10 h-9 text-xs"
                                  value={w.meta ?? ""}
                                  onChange={(e) =>
                                    updateWidget(screen.id, w.key, { meta: e.target.value === "" ? undefined : Number(e.target.value) })
                                  }
                                />
                              ) : (
                                <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                                  {def.unidad || "—"}
                                </span>
                              )}
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeWidget(screen.id, w.key)}
                                className="w-9 h-9 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <select
                        className={cn(selectClass, "flex-1")}
                        value=""
                        onChange={(e) => {
                          addWidget(screen.id, e.target.value);
                          e.target.value = "";
                        }}
                      >
                        <option value="">+ Agregar indicador...</option>
                        {(Object.keys(
                          available.reduce<Record<string, WidgetDef[]>>((acc, w) => {
                            const g = w.grupo || "Otros";
                            (acc[g] = acc[g] || []).push(w);
                            return acc;
                          }, {})
                        )).map((grupo) => (
                          <optgroup key={grupo} label={grupo}>
                            {available
                              .filter((w) => (w.grupo || "Otros") === grupo)
                              .map((w) => (
                                <option key={w.key} value={w.key}>
                                  {w.label} ({w.tipo})
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* ════════ VISTA PREVIA ════════ */}
      <Card className="p-6 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-black uppercase tracking-[0.35em] text-brand flex items-center gap-2">
            <Eye size={12} /> Vista previa en vivo
          </p>
          {dirty && (
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-500">
              * cambios sin guardar: la vista previa refleja lo guardado
            </span>
          )}
        </div>

        {previewUrl ? (
          <div className="relative w-full aspect-video border border-brand/30 rounded-xl bg-black overflow-hidden">
            <iframe
              key={`${selectedTv?.id}-${selectedTv?.uid}`}
              src={previewUrl}
              title="Vista previa de la TV"
              className="w-[1280px] h-[720px] border-none origin-top-left"
              style={{ transform: "scale(0.62)", pointerEvents: "none" }}
            />
          </div>
        ) : (
          <div className="py-16 text-center space-y-3 border border-dashed border-zinc-200 dark:border-white/[0.08] rounded-xl">
            <Eye size={28} className="mx-auto text-muted-foreground" />
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.25em]">
              Selecciona una TV concreta para previsualizarla
            </p>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
              La plantilla general se aplica a todas las TVs que no tengan configuración propia
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

/** Esquema visual del layout: replica la rejilla que se verá en la TV. */
function industrialSlot(index: number, count: number) {
  if (count === 4) {
    return [
      { col: 2, row: 2 },
      { col: 2, row: 2 },
      { col: 2, row: 1 },
      { col: 2, row: 1 },
    ][index] || { col: 2, row: 1 };
  }
  if (index === 0) return { col: 2, row: 2 };
  if (index === 1) return { col: 1, row: 2 };
  if (index <= 3) return { col: 1, row: 1 };
  if (index === 4 && count === 5) return { col: 4, row: 1 };
  if (index <= 5) return { col: 2, row: 1 };
  return { col: 4, row: 1 };
}

function LayoutWireframe({
  layout,
  widgets,
  labelFor,
}: {
  layout: string;
  widgets: WidgetSlot[];
  labelFor: (key: string) => string;
}) {
  const isIndustrial = layout === "industrial";
  const cols = layout === "grid3" ? 3 : layout === "grid2" ? 2 : layout === "hud" ? 3 : isIndustrial ? 4 : 1;
  const isHud = layout === "hud";

  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {isIndustrial ? (
        widgets.length === 0 ? (
          <div className="col-span-full rounded-md bg-white/5 border border-dashed border-white/10 py-6 text-center">
            <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Sin indicadores</span>
          </div>
        ) : (
          widgets.map((w, i) => {
            const slot = industrialSlot(i, widgets.length);
            return (
              <div
                key={`${w.key}-${i}`}
                className={`rounded-md border flex items-center justify-center p-2 min-h-[34px] ${
                  i === 0 ? "bg-brand/15 border-brand/30" : "bg-white/5 border-white/10"
                }`}
                style={{ gridColumn: `span ${slot.col}`, gridRow: `span ${slot.row}` }}
              >
                <span
                  className={`text-[8px] font-black uppercase tracking-widest text-center truncate ${
                    i === 0 ? "text-brand" : "text-muted-foreground"
                  }`}
                >
                  {labelFor(w.key)}
                </span>
              </div>
            );
          })
        )
      ) : isHud ? (
        <>
          <div className="rounded-md bg-brand/15 border border-brand/30 flex items-center justify-center p-2" style={{ gridRow: "1 / span 2" }}>
            <span className="text-[8px] font-black uppercase tracking-widest text-brand text-center truncate">
              {widgets[0] ? labelFor(widgets[0].key) : "Principal"}
            </span>
          </div>
          {[1, 2].map((i) => (
            <div key={i} className="rounded-md bg-white/5 border border-white/10 flex items-center justify-center p-2">
              <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground text-center truncate">
                {widgets[i] ? labelFor(widgets[i].key) : "—"}
              </span>
            </div>
          ))}
        </>
      ) : widgets.length === 0 ? (
        <div className="col-span-full rounded-md bg-white/5 border border-dashed border-white/10 py-6 text-center">
          <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Sin indicadores</span>
        </div>
      ) : (
        widgets.map((w) => (
          <div key={w.key} className="rounded-md bg-white/5 border border-white/10 flex items-center justify-center p-2 min-h-[34px]">
            <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground text-center truncate">
              {labelFor(w.key)}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
