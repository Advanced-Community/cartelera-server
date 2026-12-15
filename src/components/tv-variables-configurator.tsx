"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import {

  ArrowDown,

  ArrowUp,

  ChevronDown,

  ChevronLeft,

  ChevronRight,

  Eye,

  EyeOff,

  GripVertical,

  Loader2,

  Pencil,

  Plus,

  Save,

  Search,

  SlidersHorizontal,

  Trash2,

} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Card } from "@/components/ui/card";

import { Input } from "@/components/ui/input";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { toast } from "sonner";

import { cn } from "@/lib/utils";

import { API_BASE_URL } from "@/lib/api-config";

import {
  TvPreview,
  type MantenimientoBundle,
  type PreviewScreen,
  type PreviewUmbrales,
  type PreviewWidget,
  type PreviewRect,
} from "@/components/tv-preview";


type CatalogWidget = {

  key: string;

  label: string;

  descripcion: string;

  tipo: string;

  formatos: string[];

  unidad?: string;

  grupo?: string;

  variable?: string;

};



type UmbralDefecto = { minimo: number | null; maximo: number | null };



type Catalog = {

  widgets: CatalogWidget[];

  layouts?: unknown[];

  iconos?: { key: string; label: string }[];

  tipos_widget?: { key: string; label: string; formato: string }[];

  umbrales_default?: Record<string, UmbralDefecto>;

};



type Rango = { min: string | number | null; max: string | number | null };



type UmbralesConfig = {

  normal: Rango;

  aviso: Rango;

  critico: Rango;

};



type EstadoEstilo = { fondo: string; fuente: string };

type EstiloEstados = Record<"normal" | "aviso" | "critico", EstadoEstilo>;

type VariableConfig = {

  label: string;

  unidad: string;

  icono: string;

  tipo: string;

  formato: string;

  size: string;

  animacion: string;

  x?: number | null;

  y?: number | null;

  w?: number | null;

  h?: number | null;

  umbrales: UmbralesConfig;

  fondo: string;

  colores: { normal: string; aviso: string; critico: string };

  estilos: EstiloEstados;

  screenId: string;

  visible: boolean;

  order: number;

};



type WidgetSlot = {

  key: string;

  formato: string;

  meta?: number;

  order?: number;

  size?: string;

  animacion?: string;

  x?: number | null;

  y?: number | null;

  w?: number | null;

  h?: number | null;

  tipo?: string;

  label?: string;

  unidad?: string;

  icono?: string;

  umbrales?: unknown;

  fondo?: string | null;

  colores?: { normal?: string | null; aviso?: string | null; critico?: string | null } | null;

  estilos?: EstiloEstados | null;

};



type ScreenDef = {

  id: string;

  label: string;

  layout: string;

  theme?: string;

  code?: string;

  resumen?: boolean;

  widgets: WidgetSlot[];

};



type SlidesConfig = {

  screens: ScreenDef[];

  variables?: Record<string, VariableConfig>;

  config_version?: number;

  slide_duration_ms?: number;

  topbar?: { scale?: number };

  complemento?: unknown;

};



type TvRow = {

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

};



type VariableRow = { def: CatalogWidget; cfg: VariableConfig };



type MqttTopic = {

  id: number;

  topic: string;

  payload_muestra?: string | null;

  ultimo_valor?: number | string | null;

  ultima_vez?: string | null;

  hits?: number;

  estado: 'nuevo' | 'ignorado' | 'activo';

  variable_key?: string | null;

  label?: string | null;

  unidad?: string | null;

  maquina_nombre?: string | null;

  formato?: string | null;

  icono?: string | null;

};



const EMPRESA_MANTENIMIENTO = 3;

const PAGE_SIZE = 10;

const OVERVIEW_HEIGHT_PATTERN = [1, 1.2, 0.85, 1.1, 0.9, 1.25, 1.05, 1.15];

const OVERVIEW_COL_PATTERNS = [
  [1, 1, 1, 1, 1, 1],
  [1.5, 1, 0.8, 1.2],
  [0.8, 1.25, 1, 1.45],
  [1.1, 0.75, 1.3, 1],
  [1, 1.6, 0.9, 1.1, 0.8],
];

export function overviewRects(count: number): PreviewRect[] {
  if (!count || count <= 0) return [];

  const rows = Math.min(count, Math.max(1, Math.round(count / 4)));
  const counts: number[] = [];
  let remaining = count;
  for (let i = 0; i < rows; i += 1) {
    const rowsLeft = rows - i;
    const take = Math.ceil(remaining / rowsLeft);
    counts.push(take);
    remaining -= take;
  }

  const weights = counts.map((_, i) => OVERVIEW_HEIGHT_PATTERN[i % OVERVIEW_HEIGHT_PATTERN.length]);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const rowTops: number[] = [];
  let acc = 0;
  for (let r = 0; r < rows; r += 1) {
    rowTops.push(Number(acc.toFixed(3)));
    acc += (weights[r] / totalWeight) * 100;
  }
  rowTops.push(100);

  const rects: PreviewRect[] = [];

  for (let r = 0; r < rows; r += 1) {
    const perRow = counts[r];
    if (perRow <= 0) continue;
    const y = rowTops[r];
    const rowHeight = Number((rowTops[r + 1] - y).toFixed(3));
    const pattern = OVERVIEW_COL_PATTERNS[r % OVERVIEW_COL_PATTERNS.length];
    const colWeights = Array.from({ length: perRow }, (_, c) => pattern[c % pattern.length]);
    const totalCol = colWeights.reduce((a, b) => a + b, 0);
    const colBounds: number[] = [0];
    let cacc = 0;

    for (let c = 0; c < perRow; c += 1) {
      cacc += (colWeights[c] / totalCol) * 100;
      colBounds.push(c === perRow - 1 ? 100 : Number(cacc.toFixed(3)));
    }

    for (let c = 0; c < perRow; c += 1) {
      const x = colBounds[c];
      const right = colBounds[c + 1];
      rects.push({
        x,
        y,
        w: Number((right - x).toFixed(3)),
        h: rowHeight,
      });
    }
  }

  return rects;
}

const RANGOS: { key: keyof UmbralesConfig; label: string; color: string }[] = [

  { key: "normal", label: "Normal", color: "text-emerald-500" },

  { key: "aviso", label: "Advertencia", color: "text-amber-500" },

  { key: "critico", label: "Crítico", color: "text-red-500" },

];

const COLORES_ALERTA_DEFECTO: Record<keyof UmbralesConfig, string> = {
  normal: "#34d399",
  aviso: "#f5b301",
  critico: "#ff5a4f",
};

const PALETA_FONDOS = [
  "#0f1416",
  "#111718",
  "#1b2224",
  "#182022",
  "#1d2b3a",
  "#10241c",
  "#2a1e12",
  "#2b1414",
  "#241a33",
  "#0b2b33",
  "#3a2f0b",
  "#202a2e",
];

const PALETA_ALERTAS = [
  "#34d399",
  "#22c55e",
  "#f5b301",
  "#f59e0b",
  "#ff5a4f",
  "#ef4444",
  "#3b82f6",
  "#22d3ee",
  "#a855f7",
  "#ec4899",
  "#84cc16",
  "#e2e8f0",
];

const PALETA_FUENTE = [
  "#f8fafc",
  "#e2e8f0",
  "#a1a1aa",
  "#34d399",
  "#22c55e",
  "#f5b301",
  "#f59e0b",
  "#ff5a4f",
  "#ef4444",
  "#3b82f6",
  "#22d3ee",
  "#a855f7",
];

const ESTADOS_ESTILO: { key: keyof EstiloEstados; label: string }[] = [
  { key: "normal", label: "Normal" },
  { key: "aviso", label: "Advertencia" },
  { key: "critico", label: "Crítico" },
];

const estilosVacios = (): EstiloEstados => ({
  normal: { fondo: "", fuente: "" },
  aviso: { fondo: "", fuente: "" },
  critico: { fondo: "", fuente: "" },
});

const normalizarEstilos = (value?: EstiloEstados | null): EstiloEstados => {
  const base = estilosVacios();
  if (!value) return base;
  (["normal", "aviso", "critico"] as const).forEach((key) => {
    base[key] = {
      fondo: value[key]?.fondo ?? "",
      fuente: value[key]?.fuente ?? "",
    };
  });
  return base;
};

function ColorPalette({
  label,
  value,
  onChange,
  palette,
  allowEmpty = false,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  palette: string[];
  allowEmpty?: boolean;
}) {
  const current = (value || "").toLowerCase();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">{label}</label>
        {allowEmpty ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className={cn(
              "text-[8px] font-black uppercase tracking-widest transition",
              value ? "text-muted-foreground hover:text-brand" : "text-brand"
            )}
          >
            Automático
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {allowEmpty ? (
          <button
            type="button"
            title="Sin color (automático)"
            onClick={() => onChange("")}
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-md border text-[9px] font-black text-muted-foreground transition",
              current === "" ? "border-brand ring-2 ring-brand/40" : "border-dashed border-zinc-300 dark:border-white/20"
            )}
          >
            /
          </button>
        ) : null}
        {palette.map((color) => {
          const activo = current === color.toLowerCase();
          return (
            <button
              key={color}
              type="button"
              title={color}
              onClick={() => onChange(color)}
              className={cn(
                "h-6 w-6 rounded-md border transition",
                activo
                  ? "border-white/60 ring-2 ring-brand/50 dark:border-white/60"
                  : "border-black/10 hover:scale-110 dark:border-white/10"
              )}
              style={{ background: color }}
            />
          );
        })}
        <label
          className="relative flex h-6 w-6 cursor-pointer items-center justify-center rounded-md border border-dashed border-zinc-300 text-[10px] font-black text-muted-foreground transition hover:border-brand hover:text-brand dark:border-white/20"
          title="Color personalizado"
        >
          <input
            type="color"
            value={value || "#000000"}
            onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          +
        </label>
      </div>
    </div>
  );
}



const selectClass =

  "w-full bg-background dark:bg-zinc-950 border border-zinc-200 dark:border-white/10 h-9 rounded-lg px-2.5 text-[11px] text-foreground dark:text-white focus:outline-none focus:ring-brand/50 appearance-none cursor-pointer";



const FORMATO_LABELS: Record<string, string> = {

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



const SIZE_OPTIONS = [
  "auto",
  "1x1",
  "1x2",
  "2x1",
  "2x2",
  "3x1",
  "3x2",
  "4x1",
  "4x2",
];



function parseConfig(raw: unknown): SlidesConfig {

  if (!raw) return { screens: [] };

  if (typeof raw === "string") {

    try {

      return JSON.parse(raw) as SlidesConfig;

    } catch {

      return { screens: [] };

    }

  }

  return raw as SlidesConfig;

}



function iconoPorDefecto(def: CatalogWidget) {

  const texto = `${def.key} ${def.label}`.toLowerCase();

  if (/temp|calandra|galp[oó]n|helada/.test(texto)) return "thermometer";

  if (/rpm|cog|generador/.test(texto)) return "cog";

  if (/tensi[oó]n|volt|evar_volt/.test(texto)) return "power";

  if (/kva|potencia/.test(texto)) return "zap";

  if (/corriente/.test(texto)) return "waves";

  if (/factor|ratio|porcentaje/.test(texto)) return "percent";

  if (/nivel|tanque|droplet/.test(texto)) return "droplet";

  if (/congel/.test(texto)) return "snowflake";

  return "activity";

}



function formatoPorDefecto(def: CatalogWidget, index: number): string {

  const clave = (def.variable || def.key || "").toLowerCase();

  if (/ot_|ranking|lista|solicitudes|ots_/.test(clave)) return def.formatos?.[0] || "readout";

  if (/tension|volt/.test(clave)) return ["rail", "semaforo", "barra"][index % 3];

  if (/kva/.test(clave)) return "arc";

  if (/corriente/.test(clave)) return "segments";

  if (/factor/.test(clave)) return "ratio";

  if (/frecuencia/.test(clave)) return "line";

  if (/rpm/.test(clave)) return index % 2 === 0 ? "arc" : "semaforo";

  if (/temp/.test(clave)) return "tank";

  if (/nivel|congel|caland|cxnf/.test(clave)) return index % 2 === 0 ? "tank" : "contador";

  return def.formatos?.[0] || "readout";

}



function animacionPorDefecto(def: CatalogWidget, index: number): string {

  const clave = (def.variable || def.key || "").toLowerCase();

  if (/ranking/.test(clave)) return "scan";

  if (/serie|ots_por_dia/.test(clave)) return "slide";

  if (/ratio/.test(clave)) return "glow";

  if (/lista|solicitudes/.test(clave)) return "none";

  if (/ot_|ots_|horas/.test(clave)) return ["count", "glow", "pulse"][index % 3];

  if (/tension|volt/.test(clave)) return ["scan", "pulse", "glow"][index % 3];

  if (/kva|corriente|rpm/.test(clave)) return "count";

  if (/factor|frecuencia|cxnfgwk/.test(clave)) return ["pulse", "scan", "glow"][index % 3];

  if (/temp|nivel|congel|caland|cxnfcal/.test(clave)) return ["pulse", "scan", "count", "slide"][index % 4];

  return ["pulse", "scan", "count", "glow", "slide", "none"][index % 6];

}



function rangoVacio(): Rango {

  return { min: "", max: "" };

}



function normalizarUmbrales(raw: unknown): UmbralesConfig {

  const value = (raw || {}) as Partial<UmbralesConfig>;

  const rango = (r: Rango | undefined): Rango => ({

    min: r?.min ?? "",

    max: r?.max ?? "",

  });

  return {

    normal: rango(value.normal),

    aviso: rango(value.aviso),

    critico: rango(value.critico),

  };

}



function buildRows(config: SlidesConfig, catalogo: Catalog | null): VariableRow[] {

  if (!catalogo?.widgets) return [];

  const pantallas = config.screens || [];

  const presence = new Map<string, { screenId: string; order: number; widget: WidgetSlot }>();

  pantallas.forEach((screen) => {

    (screen.widgets || []).forEach((widget, wi) => {

      presence.set(widget.key, {

        screenId: screen.id,

        order: widget.order ?? wi,

        widget,

      });

    });

  });



  const rows = catalogo.widgets.map((def, index) => {

    const found = presence.get(def.key);

    const raw = config.variables?.[def.key];

    const defecto = catalogo.umbrales_default?.[def.variable || def.key];

    const cfg: VariableConfig = {

      label: raw?.label ?? def.label,

      unidad: raw?.unidad ?? def.unidad ?? "",

      icono: raw?.icono ?? iconoPorDefecto(def),

      tipo: raw?.tipo ?? "auto",

      formato: raw?.formato ?? found?.widget.formato ?? formatoPorDefecto(def, index),

      size: raw?.size ?? found?.widget.size ?? "auto",

      x: raw?.x ?? found?.widget.x ?? null,

      y: raw?.y ?? found?.widget.y ?? null,

      w: raw?.w ?? found?.widget.w ?? null,

      h: raw?.h ?? found?.widget.h ?? null,

      animacion:

        raw?.animacion && raw.animacion !== "auto"

          ? raw.animacion

          : found?.widget.animacion && found.widget.animacion !== "auto"

          ? found.widget.animacion

          : animacionPorDefecto(def, index),

      umbrales: normalizarUmbrales(

        raw?.umbrales ?? {

          normal: { min: defecto?.minimo ?? "", max: defecto?.maximo ?? "" },

          aviso: rangoVacio(),

          critico: rangoVacio(),

        }

      ),

      fondo: raw?.fondo ?? found?.widget.fondo ?? "",

      colores: {
        normal: raw?.colores?.normal ?? found?.widget.colores?.normal ?? COLORES_ALERTA_DEFECTO.normal,
        aviso: raw?.colores?.aviso ?? found?.widget.colores?.aviso ?? COLORES_ALERTA_DEFECTO.aviso,
        critico: raw?.colores?.critico ?? found?.widget.colores?.critico ?? COLORES_ALERTA_DEFECTO.critico,
      },

      estilos: normalizarEstilos(raw?.estilos ?? found?.widget.estilos),

      screenId: raw?.screenId ?? found?.screenId ?? pantallas[0]?.id ?? "",

      visible: raw?.visible ?? Boolean(found),

      order: raw?.order ?? found?.order ?? index,

    };

    return { def, cfg };

  });



  return rows.sort((a, b) => {
    const aMqtt = a.def.grupo === "MQTT Detectadas" ? 0 : 1;
    const bMqtt = b.def.grupo === "MQTT Detectadas" ? 0 : 1;
    if (aMqtt !== bMqtt) return aMqtt - bMqtt;
    return a.cfg.order - b.cfg.order;
  });

}



function numeroOvacio(valor: string | number | null): number | null {

  if (valor === "" || valor === null || valor === undefined) return null;

  const n = Number(valor);

  return Number.isFinite(n) ? n : null;

}



function VariableEditorDrawer({
  open,
  onOpenChange,
  row,
  screens,
  tipos,
  iconos,
  onUpdate,
  onUpdateUmbral,
  onRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: VariableRow | null;
  screens: ScreenDef[];
  tipos: { key: string; label: string; formato: string }[];
  iconos: { key: string; label: string }[];
  onUpdate: (key: string, patch: Partial<VariableConfig>) => void;
  onUpdateUmbral: (key: string, nivel: keyof UmbralesConfig, campo: keyof Rango, valor: string) => void;
  onRemove: (key: string) => void;
}) {
  if (!row) return null;

  const { def, cfg } = row;
  const formatos = Array.isArray(def.formatos) ? def.formatos : [];
  const formatoOpciones = formatos.includes(cfg.formato) ? formatos : [cfg.formato, ...formatos];
  const sizeOpciones = SIZE_OPTIONS.includes(cfg.size) ? SIZE_OPTIONS : [cfg.size, ...SIZE_OPTIONS];
  const iconoOpciones = iconos.length ? iconos.map((icon) => icon.key) : [cfg.icono];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="fixed left-auto right-0 top-0 h-full w-full max-w-md translate-x-0 translate-y-0 gap-0 overflow-y-auto rounded-none border-l border-zinc-200 bg-background p-0 data-[state=open]:animate-none data-[state=closed]:animate-none dark:border-white/10 sm:rounded-none">
        <DialogHeader className="border-b border-zinc-200 px-5 py-4 dark:border-white/10">
          <DialogTitle className="flex items-center gap-2 pr-8 text-[11px] font-black uppercase tracking-widest">
            <SlidersHorizontal size={15} className="text-brand" />
            Editor de variable
          </DialogTitle>
          <DialogDescription className="truncate font-mono text-[10px]">
            {cfg.label || def.label} · {def.variable || def.key}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-5 py-5">
          <p className="rounded-lg border border-brand/20 bg-brand/5 px-3 py-2 text-[10px] font-bold text-brand">
            Los cambios se reflejan al instante en la vista previa. Guardá para enviarlos a la TV.
          </p>

          <div className="space-y-1">
            <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Nombre visible</label>
            <Input
              value={cfg.label}
              onChange={(event) => onUpdate(def.key, { label: event.target.value })}
              className="h-10 bg-muted/50 text-xs font-bold uppercase dark:bg-white/5"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Unidad</label>
              <Input
                value={cfg.unidad}
                onChange={(event) => onUpdate(def.key, { unidad: event.target.value })}
                className="h-9 bg-muted/50 text-xs dark:bg-white/5"
                placeholder="°C, V, %..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Orden</label>
              <Input
                type="number"
                value={cfg.order}
                onChange={(event) => onUpdate(def.key, { order: Number(event.target.value) })}
                className="h-9 bg-muted/50 text-xs dark:bg-white/5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Icono</label>
              <select
                className={selectClass}
                value={cfg.icono}
                onChange={(event) => onUpdate(def.key, { icono: event.target.value })}
              >
                {iconoOpciones.map((icon) => (
                  <option key={icon} value={icon}>
                    {iconos.find((item) => item.key === icon)?.label || icon}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Tipo</label>
              <select
                className={selectClass}
                value={cfg.tipo}
                onChange={(event) => onUpdate(def.key, { tipo: event.target.value })}
              >
                <option value="auto">Automático</option>
                {tipos.filter((tipo) => tipo.key !== "auto").map((tipo) => (
                  <option key={tipo.key} value={tipo.key}>
                    {tipo.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Formato</label>
              <select
                className={selectClass}
                value={cfg.formato}
                onChange={(event) => onUpdate(def.key, { formato: event.target.value })}
              >
                {formatoOpciones.map((formato) => (
                  <option key={formato} value={formato}>
                    {FORMATO_LABELS[formato] || formato}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Tamaño</label>
              <select
                className={selectClass}
                value={cfg.size}
                onChange={(event) => onUpdate(def.key, { size: event.target.value })}
              >
                {sizeOpciones.map((size) => (
                  <option key={size} value={size}>
                    {size === "auto" ? "Automático" : size}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Animación</label>
              <select
                className={selectClass}
                value={cfg.animacion}
                onChange={(event) => onUpdate(def.key, { animacion: event.target.value })}
              >
                <option value="none">Ninguna</option>
                <option value="pulse">Pulso</option>
                <option value="scan">Barrido</option>
                <option value="count">Conteo</option>
                <option value="alarm">Alarma</option>
                <option value="glow">Brillo</option>
                <option value="slide">Deslizamiento</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Pantalla</label>
              <select
                className={selectClass}
                value={cfg.screenId}
                onChange={(event) => onUpdate(def.key, { screenId: event.target.value })}
              >
                {screens.map((screen) => (
                  <option key={screen.id} value={screen.id}>
                    {screen.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <ColorPalette
              label="Color de fondo del widget"
              value={cfg.fondo}
              onChange={(color) => onUpdate(def.key, { fondo: color })}
              palette={PALETA_FONDOS}
              allowEmpty
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-black uppercase tracking-widest text-brand">Color por estado (fondo y fuente)</p>
              <button
                type="button"
                onClick={() => onUpdate(def.key, { estilos: estilosVacios() })}
                className="text-[8px] font-black uppercase tracking-widest text-muted-foreground transition hover:text-brand"
              >
                Restablecer
              </button>
            </div>
            {ESTADOS_ESTILO.map(({ key, label }) => (
              <div key={key} className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-foreground">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: cfg.colores[key] }} />
                  {label}
                </p>
                <div className="mt-2 space-y-2">
                  <ColorPalette
                    label="Fondo"
                    value={cfg.estilos[key].fondo}
                    onChange={(color) =>
                      onUpdate(def.key, {
                        estilos: { ...cfg.estilos, [key]: { ...cfg.estilos[key], fondo: color } },
                      })
                    }
                    palette={PALETA_FONDOS}
                    allowEmpty
                  />
                  <ColorPalette
                    label="Color de fuente"
                    value={cfg.estilos[key].fuente}
                    onChange={(color) =>
                      onUpdate(def.key, {
                        estilos: { ...cfg.estilos, [key]: { ...cfg.estilos[key], fuente: color } },
                      })
                    }
                    palette={PALETA_FUENTE}
                    allowEmpty
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-[9px] font-black uppercase tracking-widest text-brand">Umbrales y alertas visuales</p>
            {RANGOS.map(({ key, label, color }) => (
              <div key={key} className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <p className={cn("flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest", color)}>
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: cfg.colores[key] }} />
                  {label}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="Mín"
                    value={cfg.umbrales[key].min ?? ""}
                    onChange={(event) => onUpdateUmbral(def.key, key, "min", event.target.value)}
                    className="h-9 bg-background text-xs dark:bg-zinc-950"
                  />
                  <Input
                    type="number"
                    placeholder="Máx"
                    value={cfg.umbrales[key].max ?? ""}
                    onChange={(event) => onUpdateUmbral(def.key, key, "max", event.target.value)}
                    className="h-9 bg-background text-xs dark:bg-zinc-950"
                  />
                </div>
                <div className="mt-2">
                  <ColorPalette
                    label="Color de la alerta"
                    value={cfg.colores[key]}
                    onChange={(valor) => onUpdate(def.key, { colores: { ...cfg.colores, [key]: valor } })}
                    palette={PALETA_ALERTAS}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-zinc-200 bg-background/95 px-5 py-4 backdrop-blur dark:border-white/10">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onUpdate(def.key, { visible: !cfg.visible })}
            className="h-9 text-[9px] font-black uppercase tracking-widest"
          >
            {cfg.visible ? <EyeOff size={13} /> : <Eye size={13} />}
            {cfg.visible ? "Ocultar" : "Mostrar"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRemove(def.key)}
            className="h-9 text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-red-600"
          >
            <Trash2 size={13} />
            Quitar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="ml-auto h-9 bg-brand text-[9px] font-black uppercase tracking-widest text-white hover:bg-brand/90"
          >
            Listo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TvVariablesConfigurator() {

  const [tvs, setTvs] = useState<TvRow[]>([]);

  const [catalogo, setCatalogo] = useState<Catalog | null>(null);

  const [tvId, setTvId] = useState("");

  const [config, setConfig] = useState<SlidesConfig>({ screens: [] });

  const [rows, setRows] = useState<VariableRow[]>([]);

  const [mqttTopics, setMqttTopics] = useState<MqttTopic[]>([]);

  const [mqttLoading, setMqttLoading] = useState(false);

  const [busqueda, setBusqueda] = useState("");

  const [soloVisibles, setSoloVisibles] = useState(false);

  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const [editorKey, setEditorKey] = useState<string | null>(null);

  const [traySearch, setTraySearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [dirty, setDirty] = useState(false);

  const [page, setPage] = useState(1);

  const [bundle, setBundle] = useState<MantenimientoBundle | null>(null);

  const [bundleLoading, setBundleLoading] = useState(false);



  const authHeaders = useCallback(

    () => ({ Authorization: `Bearer ${localStorage.getItem("curex_token")}` }),

    []

  );



  const jsonHeaders = useCallback(

    () => ({ "Content-Type": "application/json", ...authHeaders() }),

    [authHeaders]

  );



  const loadMqttTopics = useCallback(async () => {

    setMqttLoading(true);

    try {

      const res = await fetch(`${API_BASE_URL}/mantenimiento/mqtt-topics?empresa_id=${EMPRESA_MANTENIMIENTO}&estado=nuevo`, { headers: authHeaders() });

      const json = await res.json();

      setMqttTopics(Array.isArray(json?.data) ? json.data : []);

    } catch {

      toast.error('No se pudieron cargar topics MQTT detectados');

    } finally {

      setMqttLoading(false);

    }

  }, [authHeaders]);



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

        const listaTvs = Array.isArray(tvJson?.data) ? tvJson.data : Array.isArray(tvJson) ? tvJson : [];

        const mantenimiento = listaTvs.filter(

          (tv: TvRow) => Number(tv.empresa_id) === EMPRESA_MANTENIMIENTO

        );

        setTvs(mantenimiento);

        if (Array.isArray(catJson?.data?.widgets)) setCatalogo(catJson.data);

        const preferida = mantenimiento.find((tv: TvRow) => tv.uid === "TV-MANTENIMIENTO") || mantenimiento[0];

        if (preferida) setTvId(String(preferida.id));

      } catch {

        toast.error("Error al cargar el catálogo de variables");

      } finally {

        setLoading(false);

      }

    };

    boot();

    loadMqttTopics();

  }, [authHeaders, loadMqttTopics]);



  useEffect(() => {

    const tv = tvs.find((item) => String(item.id) === tvId);

    if (!tv || !catalogo) return;

    const parsed = parseConfig(tv.slides_config);

    const originalScreens = parsed.screens || [];
    const requiereMigracion = originalScreens.some(
      (screen) => screen.id?.startsWith("screen-") && screen.layout === "grid2" && !screen.theme
    );
    const screens = originalScreens.map((screen) =>
      screen.id?.startsWith("screen-") && screen.layout === "grid2" && !screen.theme
        ? { ...screen, layout: "industrial", theme: "industrial" }
        : screen
    );

    setConfig({ ...parsed, screens, slide_duration_ms: tv.slide_duration_ms || 16000 });

    setRows(buildRows(parsed, catalogo));

    setDirty(requiereMigracion);

  }, [tvId, tvs, catalogo]);



  const selectedTv = tvs.find((tv) => String(tv.id) === tvId);



  const loadBundle = useCallback(async () => {

    setBundleLoading(true);

    try {

      const mes = new Date().toISOString().slice(0, 7);

      const maquinaId = selectedTv?.maquina_id && selectedTv.maquina_id > 0 ? selectedTv.maquina_id : null;

      const query = new URLSearchParams({ empresa_id: String(EMPRESA_MANTENIMIENTO), mes });

      if (maquinaId) query.set("maquina_id", String(maquinaId));

      const res = await fetch(`${API_BASE_URL}/public/mantenimiento?${query.toString()}`);

      const json = await res.json();

      if (json?.success) setBundle(json.data as MantenimientoBundle);

    } catch {

      // La vista previa tolera la ausencia de datos: muestra "sin datos".

    } finally {

      setBundleLoading(false);

    }

  }, [selectedTv?.maquina_id]);



  useEffect(() => {

    if (!selectedTv) return;

    loadBundle();

  }, [selectedTv, loadBundle]);



  const tipos = useMemo(

    () => catalogo?.tipos_widget || [{ key: "auto", label: "Automático (visual actual)", formato: "" }],

    [catalogo]

  );



  const iconos = useMemo(() => catalogo?.iconos || [], [catalogo]);



  const visibles = rows.filter((row) => row.cfg.visible).length;

  const rowsTray = useMemo(() => {
    const texto = traySearch.trim().toLowerCase();
    if (!texto) return rows;
    return rows.filter((row) =>
      `${row.def.label} ${row.cfg.label} ${row.def.key} ${row.def.grupo || ""}`
        .toLowerCase()
        .includes(texto)
    );
  }, [rows, traySearch]);

  const editorRow = useMemo(
    () => rows.find((row) => row.def.key === editorKey) ?? null,
    [rows, editorKey]
  );



  const rowsFiltradas = useMemo(() => {

    const texto = busqueda.trim().toLowerCase();

    return rows.filter((row) => {

      if (soloVisibles && !row.cfg.visible) return false;

      if (!texto) return true;

      return `${row.def.label} ${row.cfg.label} ${row.def.key} ${row.def.grupo || ""}`

        .toLowerCase()

        .includes(texto);

    });

  }, [rows, busqueda, soloVisibles]);



  const totalPages = Math.max(1, Math.ceil(rowsFiltradas.length / PAGE_SIZE));

  const pageStart = (page - 1) * PAGE_SIZE;

  const pagedRows = rowsFiltradas.slice(pageStart, pageStart + PAGE_SIZE);



  useEffect(() => {
    setPage(1);
  }, [busqueda, soloVisibles, tvId]);



  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);



  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    if (start > 2) pages.push(-1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (end < totalPages - 1) pages.push(-2);
    pages.push(totalPages);
    return pages;
  }, [page, totalPages]);



  const previewScreens = useMemo<PreviewScreen[]>(() => {
    const rowByKey = new Map(rows.map((row) => [row.def.key, row]));

    return (config.screens || []).map((screen) => {
      const widgets: PreviewWidget[] = [];
      const seen = new Set<string>();

      if (screen.resumen) {
        const visibles = rows
          .filter(({ cfg }) => cfg.visible)
          .slice()
          .sort(
            (a, b) =>
              (a.cfg.order ?? 0) - (b.cfg.order ?? 0) || a.def.key.localeCompare(b.def.key)
          );
        const rects = overviewRects(visibles.length);

        visibles.forEach(({ def, cfg }, index) => {
          const rect = rects[index];

          widgets.push({
            key: def.key,
            label: cfg.label || def.label,
            unidad: cfg.unidad || def.unidad || "",
            icono: cfg.icono || iconoPorDefecto(def),
            formato: cfg.formato,
            tipo: cfg.tipo,
            size: cfg.size,
            x: rect ? rect.x : null,
            y: rect ? rect.y : null,
            w: rect ? rect.w : null,
            h: rect ? rect.h : null,
            order: index,
            umbrales: cfg.umbrales as PreviewUmbrales,
            fondo: cfg.fondo,
            colores: cfg.colores,
            estilos: cfg.estilos,
            variable: def.variable || def.key,
            telemetria: true,
          });
        });

        return { id: screen.id, label: screen.label, layout: screen.layout, widgets, resumen: true };
      }

      (screen.widgets || []).forEach((widget) => {
        const row = rowByKey.get(widget.key);

        if (row) {
          if (!row.cfg.visible || row.cfg.screenId !== screen.id) return;
          widgets.push({
            key: widget.key,
            label: row.cfg.label || row.def.label || widget.key,
            unidad: row.cfg.unidad || row.def.unidad || "",
            icono: row.cfg.icono || iconoPorDefecto(row.def),
            formato: row.cfg.formato,
            tipo: row.cfg.tipo,
            size: row.cfg.size,
            x: row.cfg.x,
            y: row.cfg.y,
            w: row.cfg.w,
            h: row.cfg.h,
            order: row.cfg.order,
            umbrales: row.cfg.umbrales as PreviewUmbrales,
            fondo: row.cfg.fondo,
            colores: row.cfg.colores,
            estilos: row.cfg.estilos,
            variable: row.def.variable || widget.key,
            telemetria: true,
          });
          seen.add(widget.key);
          return;
        }

        widgets.push({
          key: widget.key,
          label: widget.label || widget.key.replace(/_/g, " "),
          unidad: widget.unidad || "",
          icono: widget.icono || "",
          formato: widget.formato || "big-number",
          tipo: widget.tipo || "auto",
          size: widget.size,
          x: widget.x,
          y: widget.y,
          w: widget.w,
          h: widget.h,
          order: widget.order ?? 0,
          umbrales: (widget.umbrales as PreviewUmbrales) ?? undefined,
          fondo: widget.fondo ?? null,
          colores: widget.colores ?? null,
          estilos: widget.estilos ?? null,
          variable: widget.key,
          telemetria: false,
        });
        seen.add(widget.key);
      });

      rows.forEach(({ def, cfg }) => {
        if (!cfg.visible || cfg.screenId !== screen.id) return;
        if (seen.has(def.key)) return;

        widgets.push({
          key: def.key,
          label: cfg.label || def.label,
          unidad: cfg.unidad || def.unidad || "",
          icono: cfg.icono || iconoPorDefecto(def),
          formato: cfg.formato,
          tipo: cfg.tipo,
          size: cfg.size,
          x: cfg.x,
          y: cfg.y,
          w: cfg.w,
          h: cfg.h,
          order: cfg.order,
          umbrales: cfg.umbrales as PreviewUmbrales,
          fondo: cfg.fondo,
          colores: cfg.colores,
          estilos: cfg.estilos,
          variable: def.variable || def.key,
          telemetria: true,
        });
      });

      widgets.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      return { id: screen.id, label: screen.label, layout: screen.layout, widgets };
    });
  }, [config.screens, rows]);



  const updateCfg = (key: string, patch: Partial<VariableConfig>) => {

    setRows((prev) =>

      prev.map((row) => (row.def.key === key ? { ...row, cfg: { ...row.cfg, ...patch } } : row))

    );

    setDirty(true);

  };



  const layoutWidget = (key: string, rect: PreviewRect | null) => {
    const patch: Partial<VariableConfig> = rect
      ? { x: rect.x, y: rect.y, w: rect.w, h: rect.h }
      : { x: null, y: null, w: null, h: null };

    updateCfg(key, patch);

    setConfig((prev) => ({
      ...prev,
      screens: (prev.screens || []).map((screen) => ({
        ...screen,
        widgets: (screen.widgets || []).map((widget) =>
          widget.key === key
            ? { ...widget, ...(rect
                ? { x: rect.x, y: rect.y, w: rect.w, h: rect.h }
                : { x: null, y: null, w: null, h: null }) }
            : widget
        ),
      })),
    }));
  };



  const reorderScreenWidgets = (screenId: string, fromIndex: number, toIndex: number) => {
    const screen = previewScreens.find((item) => item.id === screenId);
    if (!screen) return;

    const keys = screen.widgets.map((widget) => widget.key);
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= keys.length ||
      toIndex >= keys.length
    ) {
      return;
    }

    const [moved] = keys.splice(fromIndex, 1);
    keys.splice(toIndex, 0, moved);

    const keySet = new Set(keys);
    const rowKeys = new Set(rows.map((row) => row.def.key));
    const orderOf = new Map<string, number>();

    rows.forEach((row) => {
      if (keySet.has(row.def.key)) orderOf.set(row.def.key, row.cfg.order);
    });

    const stored = (config.screens || []).find((item) => item.id === screenId);
    (stored?.widgets || []).forEach((widget) => {
      if (!rowKeys.has(widget.key) && keySet.has(widget.key)) {
        orderOf.set(widget.key, widget.order ?? 0);
      }
    });

    const slots = keys.map((key) => orderOf.get(key) ?? 0).sort((a, b) => a - b);
    const orderByKey = new Map(keys.map((key, position) => [key, slots[position] ?? position]));

    setRows((prev) =>
      prev.map((row) =>
        keySet.has(row.def.key)
          ? { ...row, cfg: { ...row.cfg, order: orderByKey.get(row.def.key) ?? row.cfg.order } }
          : row
      )
    );

    setConfig((prev) => ({
      ...prev,
      screens: (prev.screens || []).map((item) =>
        item.id === screenId
          ? {
              ...item,
              widgets: (item.widgets || []).map((widget) =>
                orderByKey.has(widget.key)
                  ? { ...widget, order: orderByKey.get(widget.key) ?? widget.order }
                  : widget
              ),
            }
          : item
      ),
    }));
    setDirty(true);

  };



  const addWidgetToScreen = (key: string, screenId: string, index?: number) => {
    const row = rows.find((item) => item.def.key === key);
    const screen = (config.screens || []).find((item) => item.id === screenId);
    if (!row || !screen) return;

    const current = previewScreens.find((item) => item.id === screenId);
    const currentKeys = (current?.widgets || []).map((widget) => widget.key);
    const existingIndex = currentKeys.indexOf(key);

    if (existingIndex >= 0 && typeof index === "number") {
      const toIndex = Math.max(0, Math.min(Math.round(index), currentKeys.length - 1));
      reorderScreenWidgets(screenId, existingIndex, toIndex);
      return;
    }

    const keys = currentKeys.filter((item) => item !== key);
    const insertAt =
      typeof index === "number"
        ? Math.max(0, Math.min(Math.round(index), keys.length))
        : keys.length;
    keys.splice(insertAt, 0, key);

    const orderByKey = new Map(keys.map((item, position) => [item, position]));

    setRows((prev) =>
      prev.map((item) => {
        if (item.def.key === key) {
          return {
            ...item,
            cfg: {
              ...item.cfg,
              visible: true,
              screenId,
              order: orderByKey.get(key) ?? insertAt,
            },
          };
        }
        if (orderByKey.has(item.def.key)) {
          return {
            ...item,
            cfg: { ...item.cfg, order: orderByKey.get(item.def.key) ?? item.cfg.order },
          };
        }
        return item;
      })
    );

    setConfig((prev) => ({
      ...prev,
      screens: (prev.screens || []).map((item) => {
        if (item.id !== screenId) return item;
        const existing = item.widgets || [];
        const meta = (config.screens || [])
          .flatMap((screenItem) => screenItem.widgets || [])
          .find((widget) => widget.key === key)?.meta;
        const updated = existing
          .filter((widget) => widget.key !== key)
          .map((widget) =>
            orderByKey.has(widget.key)
              ? { ...widget, order: orderByKey.get(widget.key) ?? widget.order }
              : widget
          );
        const added: WidgetSlot = {
          key,
          formato: row.cfg.formato,
          ...(meta !== undefined ? { meta } : {}),
          order: orderByKey.get(key) ?? insertAt,
          size: row.cfg.size,
          x: row.cfg.x,
          y: row.cfg.y,
          w: row.cfg.w,
          h: row.cfg.h,
          animacion: row.cfg.animacion,
          tipo: row.cfg.tipo,
          label: row.cfg.label,
          unidad: row.cfg.unidad,
          icono: row.cfg.icono,
          umbrales: row.cfg.umbrales,
          fondo: row.cfg.fondo,
          colores: row.cfg.colores,
          estilos: row.cfg.estilos,
        };
        return { ...item, widgets: [...updated, added] };
      }),
    }));

    setDirty(true);
  };



  const removeWidget = (key: string) => {
    updateCfg(key, { visible: false });
    setExpandedKey((current) => (current === key ? null : current));
    setEditorKey((current) => (current === key ? null : current));
  };

  const addScreen = () => {
    const newId = `screen-${Date.now().toString(36)}`;
    setConfig((prev) => {
      const screens = prev.screens || [];
      const referencia = screens[screens.length - 1] || screens[0];
      const layout = referencia?.layout || "industrial";
      const theme = referencia?.theme || (layout === "industrial" ? "industrial" : undefined);
      return {
        ...prev,
        screens: [
          ...screens,
          {
            id: newId,
            label: `PANTALLA ${screens.length + 1}`,
            layout,
            ...(theme ? { theme } : {}),
            widgets: [],
          },
        ],
      };
    });
    setDirty(true);
    toast.success("Nueva pantalla creada");
  };

  const removeScreen = (screenId: string) => {
    if ((config.screens || []).length <= 1) {
      toast.error("Debe haber al menos una pantalla en la cartelera");
      return;
    }
    setConfig((prev) => ({
      ...prev,
      screens: (prev.screens || []).filter((s) => s.id !== screenId),
    }));
    setDirty(true);
    toast.success("Pantalla eliminada");
  };

  const updateDuration = (durationMs: number) => {
    setConfig((prev) => ({
      ...prev,
      slide_duration_ms: durationMs,
    }));
    setDirty(true);
    toast.success(`Duración actualizada a ${durationMs / 1000}s`);
  };

  const updateTopbarScale = (scale: number) => {
    setConfig((prev) => ({
      ...prev,
      topbar: { ...(prev.topbar || {}), scale },
    }));
    setDirty(true);
  };

  const updateScreenLabel = (screenId: string, label: string) => {
    setConfig((prev) => ({
      ...prev,
      screens: (prev.screens || []).map((s) => (s.id === screenId ? { ...s, label } : s)),
    }));
    setDirty(true);
    toast.success("Nombre de pantalla actualizado");
  };



  const updateUmbral = (key: string, nivel: keyof UmbralesConfig, campo: keyof Rango, valor: string) => {

    setRows((prev) =>

      prev.map((row) =>

        row.def.key === key

          ? {

              ...row,

              cfg: {

                ...row.cfg,

                umbrales: {

                  ...row.cfg.umbrales,

                  [nivel]: { ...row.cfg.umbrales[nivel], [campo]: valor },

                },

              },

            }

          : row

      )

    );

    setDirty(true);

  };



  const moveRow = (index: number, delta: number) => {

    const target = index + delta;

    if (target < 0 || target >= rowsFiltradas.length) return;

    const keyA = rowsFiltradas[index].def.key;

    const keyB = rowsFiltradas[target].def.key;

    setRows((prev) => {

      const next = [...prev];

      const ia = next.findIndex((row) => row.def.key === keyA);

      const ib = next.findIndex((row) => row.def.key === keyB);

      if (ia < 0 || ib < 0) return prev;

      [next[ia], next[ib]] = [next[ib], next[ia]];

      return next.map((row, i) => ({ ...row, cfg: { ...row.cfg, order: i } }));

    });

    setDirty(true);

  };



  const activarTopic = async (topic: MqttTopic) => {

    const variable_key = (topic.variable_key || topic.topic || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '').slice(0, 64);

    const body = {

      empresa_id: EMPRESA_MANTENIMIENTO,

      variable_key,

      label: topic.label || topic.topic,

      unidad: topic.unidad || '',

      maquina_nombre: topic.maquina_nombre || '',

      formato: topic.formato || 'big-number',

      icono: topic.icono || 'activity',

    };

    try {

      const res = await fetch(`${API_BASE_URL}/mantenimiento/mqtt-topics/${topic.id}/activar`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(body) });

      const json = await res.json();

      if (!json?.success) throw new Error(json?.error?.message || 'No se pudo activar');

      toast.success(`Topic activado: ${variable_key}`);

      await loadMqttTopics();

      const catRes = await fetch(`${API_BASE_URL}/catalogos/widgets?empresa_id=${EMPRESA_MANTENIMIENTO}`, { headers: authHeaders() });

      const catJson = await catRes.json();

      if (Array.isArray(catJson?.data?.widgets)) setCatalogo(catJson.data);

      setBusqueda("");
      setSoloVisibles(false);
      setPage(1);

    } catch (e) {

      toast.error(e instanceof Error ? e.message : 'Error activando topic');

    }

  };



  const ignorarTopic = async (topic: MqttTopic) => {

    try {

      const res = await fetch(`${API_BASE_URL}/mantenimiento/mqtt-topics/${topic.id}/ignorar`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify({ empresa_id: EMPRESA_MANTENIMIENTO }) });

      const json = await res.json();

      if (!json?.success) throw new Error(json?.error?.message || 'No se pudo ignorar');

      toast.success('Topic ignorado');

      await loadMqttTopics();

    } catch (e) {

      toast.error(e instanceof Error ? e.message : 'Error ignorando topic');

    }

  };



  const handleSave = async () => {

    if (!selectedTv) return toast.error("Selecciona una TV de mantenimiento");

    setSaving(true);

    try {

      const variables: Record<string, VariableConfig> = {};

      rows.forEach((row) => {

        variables[row.def.key] = {

          ...row.cfg,

          umbrales: {

            normal: {

              min: numeroOvacio(row.cfg.umbrales.normal.min),

              max: numeroOvacio(row.cfg.umbrales.normal.max),

            },

            aviso: {

              min: numeroOvacio(row.cfg.umbrales.aviso.min),

              max: numeroOvacio(row.cfg.umbrales.aviso.max),

            },

            critico: {

              min: numeroOvacio(row.cfg.umbrales.critico.min),

              max: numeroOvacio(row.cfg.umbrales.critico.max),

            },

          },

        };

      });



      const metaPorKey = new Map<string, number | undefined>();

      config.screens.forEach((screen) => {

        (screen.widgets || []).forEach((widget) => metaPorKey.set(widget.key, widget.meta));

      });



      const screens: ScreenDef[] = (config.screens || []).map((screen) => ({

        ...screen,

        widgets: [...(screen.widgets || [])],

      }));



      rows.forEach(({ def, cfg }) => {

        screens.forEach((screen) => {

          screen.widgets = screen.widgets.filter((widget) => widget.key !== def.key);

        });

        if (!cfg.visible || !cfg.screenId) return;

        const destino = screens.find((screen) => screen.id === cfg.screenId);

        if (!destino) return;

        const meta = metaPorKey.get(def.key);

        destino.widgets.push({

          key: def.key,

          formato: cfg.formato,

          ...(meta !== undefined ? { meta } : {}),

          order: cfg.order,

          size: cfg.size,

          ...(cfg.x !== null && cfg.x !== undefined ? { x: cfg.x } : {}),

          ...(cfg.y !== null && cfg.y !== undefined ? { y: cfg.y } : {}),

          ...(cfg.w !== null && cfg.w !== undefined ? { w: cfg.w } : {}),

          ...(cfg.h !== null && cfg.h !== undefined ? { h: cfg.h } : {}),

          animacion: cfg.animacion,

          tipo: cfg.tipo,

          label: cfg.label,

          unidad: cfg.unidad,

          icono: cfg.icono,

          umbrales: variables[def.key].umbrales,

          fondo: cfg.fondo,

          colores: cfg.colores,

          estilos: cfg.estilos,

        });

      });



      screens.forEach((screen) => {

        screen.widgets.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      });



      const siguiente: SlidesConfig = {

        ...config,

        screens,

        variables,

        config_version: (config.config_version || 0) + 1,

      };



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

          slides_config: siguiente,

          slide_duration_ms: config.slide_duration_ms ?? selectedTv.slide_duration_ms ?? 16000,

        }),

      });

      const json = await res.json();

      if (!res.ok || !json.success) return toast.error("No se pudo guardar la configuración");



      const refresh = await fetch(`${API_BASE_URL}/tv`, { headers: authHeaders() });

      const refreshJson = await refresh.json();

      if (refreshJson.success) {

        setTvs(

          (refreshJson.data as TvRow[]).filter(

            (tv) => Number(tv.empresa_id) === EMPRESA_MANTENIMIENTO

          )

        );

      }

      setConfig(siguiente);

      setDirty(false);

      toast.success("Variables enviadas a la cartelera");

    } catch {

      toast.error("Error al guardar las variables");

    } finally {

      setSaving(false);

    }

  };



  if (loading) {

    return (

      <Card className="p-10 flex items-center justify-center gap-3 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl">

        <Loader2 size={18} className="animate-spin text-brand" />

        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">

          Cargando variables de mantenimiento...

        </span>

      </Card>

    );

  }



  return (

    <div className="space-y-6">

      <Card className="p-6 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-5">

        <div className="flex flex-col lg:flex-row lg:items-end gap-4">

          <div className="flex-1 space-y-1.5">

            <label className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">

              TV de mantenimiento

            </label>

            <select

              className={cn(selectClass, "h-11")}

              value={tvId}

              onChange={(e) => setTvId(e.target.value)}

            >

              {tvs.map((tv) => (

                <option key={tv.id} value={tv.id}>

                  {tv.uid}

                </option>

              ))}

            </select>

          </div>

          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground pb-3">

            <Eye size={14} className="text-brand" />

            {visibles}/{rows.length} visibles

          </div>

          <Button

            onClick={handleSave}

            disabled={saving || !dirty || !selectedTv}

            className="h-11 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-[10px] px-6"

          >

            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}

            Guardar y enviar

          </Button>

        </div>



        <div className="flex flex-col md:flex-row gap-3">

          <div className="relative flex-1">

            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />

            <Input

              value={busqueda}

              onChange={(e) => setBusqueda(e.target.value)}

              placeholder="Buscar variable..."

              className="h-10 pl-9 bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-xs"

            />

          </div>

          <label className="flex items-center gap-2 px-4 h-10 rounded-lg border border-zinc-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-muted-foreground cursor-pointer">

            <input

              type="checkbox"

              className="w-4 h-4 accent-brand"

              checked={soloVisibles}

              onChange={(e) => setSoloVisibles(e.target.checked)}

            />

            Solo visibles

          </label>

        </div>

      </Card>



      <Card className="p-4 bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl space-y-3">

        <div className="flex items-center justify-between gap-3">

          <div>

            <p className="text-[10px] font-black uppercase tracking-widest text-foreground">Topics MQTT detectados (pendientes)</p>

            <p className="text-[10px] text-muted-foreground">Topics no mapeados en bandeja. Al activarlos salen de aquí y aparecen en la lista de variables.</p>

          </div>

          <Button variant="outline" size="sm" onClick={loadMqttTopics} disabled={mqttLoading} className="h-8 text-[9px] font-black uppercase tracking-widest">

            {mqttLoading ? <Loader2 size={12} className="animate-spin mr-2"/> : null}Actualizar

          </Button>

        </div>

        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">

          {mqttTopics.length === 0 && <p className="text-[10px] text-muted-foreground">Sin topics detectados aún.</p>}

          {mqttTopics.map((topic) => (

            <div key={topic.id} className="flex flex-col md:flex-row md:items-center gap-2 p-2 rounded-xl border border-zinc-200 dark:border-white/[0.06]">

              <div className="min-w-0 flex-1">

                <p className="text-[11px] font-mono truncate">{topic.topic}</p>

                <p className="text-[10px] text-muted-foreground truncate">valor: {String(topic.ultimo_valor ?? '-')} ? hits: {topic.hits ?? 0} ? estado: {topic.estado}{topic.variable_key ? ` ? var: ${topic.variable_key}` : ''}</p>

              </div>

              {topic.estado !== 'activo' ? (

                <div className="flex gap-2">

                  <Button size="sm" className="h-8 text-[9px] font-black uppercase" onClick={() => activarTopic(topic)}>Activar</Button>

                  <Button size="sm" variant="outline" className="h-8 text-[9px] font-black uppercase" onClick={() => ignorarTopic(topic)}>Ignorar</Button>

                </div>

              ) : <span className="text-[9px] font-black uppercase text-emerald-500">Activa</span>}

            </div>

          ))}

        </div>

      </Card>



      <div className="space-y-2">

        {pagedRows.map((row, index) => {

          const { def, cfg } = row;

          const expanded = expandedKey === def.key;

          const screenLabel = config.screens.find((screen) => screen.id === cfg.screenId)?.label || "Sin pantalla";

          return (

            <Card

              key={def.key}

              className={cn(

                "bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl overflow-hidden transition-colors",

                !cfg.visible && "opacity-70"

              )}

            >

              <div className="flex items-center gap-3 p-3 md:p-4">

                <button

                  type="button"

                  draggable

                  onDragStart={(event) => {
                    event.dataTransfer.setData("application/x-tv-variable", def.key);
                    event.dataTransfer.setData("text/plain", def.key);
                    event.dataTransfer.effectAllowed = "copyMove";
                  }}

                  onClick={(event) => event.stopPropagation()}

                  className="flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground transition hover:bg-brand/10 hover:text-brand active:cursor-grabbing"

                  title="Arrastrar a la vista previa"

                >

                  <GripVertical size={14} />

                </button>

                <button

                  type="button"

                  onClick={() => updateCfg(def.key, { visible: !cfg.visible })}

                  className={cn(

                    "w-9 h-9 shrink-0 rounded-lg flex items-center justify-center border transition-colors",

                    cfg.visible

                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"

                      : "border-zinc-300 dark:border-white/10 text-muted-foreground hover:text-brand"

                  )}

                  title={cfg.visible ? "Ocultar variable" : "Mostrar variable"}

                >

                  {cfg.visible ? <Eye size={15} /> : <EyeOff size={15} />}

                </button>



                <button

                  type="button"

                  onClick={() => setExpandedKey(expanded ? null : def.key)}

                  className="flex-1 min-w-0 text-left"

                >

                  <div className="flex items-center gap-2 min-w-0">

                    <p className="text-[11px] md:text-xs font-black uppercase tracking-wide truncate text-foreground">

                      {cfg.label || def.label}

                    </p>

                    {def.grupo === "MQTT Detectadas" && (
                      <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 shrink-0">
                        MQTT
                      </span>
                    )}

                    <span className="hidden sm:inline-flex text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">

                      {FORMATO_LABELS[cfg.formato] || cfg.formato}

                    </span>

                    {!cfg.visible && (

                      <span className="text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-white/10 text-muted-foreground shrink-0">

                        Oculta

                      </span>

                    )}

                  </div>

                  <p className="text-[9px] font-mono text-muted-foreground truncate mt-0.5">

                    {def.key} · {screenLabel}

                  </p>

                </button>



                <div className="hidden md:flex items-center gap-1 shrink-0">

                  <Button variant="ghost" size="icon" onClick={() => moveRow(pageStart + index, -1)} className="w-8 h-8 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10">

                    <ArrowUp size={14} />

                  </Button>

                  <Button variant="ghost" size="icon" onClick={() => moveRow(pageStart + index, 1)} className="w-8 h-8 rounded-lg text-muted-foreground hover:text-brand hover:bg-brand/10">

                    <ArrowDown size={14} />

                  </Button>

                </div>



                <button

                  type="button"

                  onClick={() => setEditorKey(def.key)}

                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 text-muted-foreground hover:border-brand/40 hover:text-brand dark:border-white/10 sm:flex"

                  aria-label="Abrir editor rápido"

                  title="Editor rápido"

                >

                  <Pencil size={14} />

                </button>

                <button

                  type="button"

                  onClick={() => setExpandedKey(expanded ? null : def.key)}

                  className="w-9 h-9 shrink-0 rounded-lg border border-zinc-200 dark:border-white/10 flex items-center justify-center text-muted-foreground hover:text-brand hover:border-brand/40"

                  aria-label={expanded ? "Cerrar edición" : "Editar variable"}

                >

                  <ChevronDown size={16} className={cn("transition-transform", expanded && "rotate-180")} />

                </button>

              </div>



              {expanded && (

                <div className="px-3 pb-4 md:px-4 md:pb-5 pt-0 space-y-4 border-t border-zinc-200 dark:border-white/[0.05]">

                  <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Nombre visible</label>

                      <Input

                        value={cfg.label}

                        onChange={(e) => updateCfg(def.key, { label: e.target.value })}

                        className="h-9 bg-muted/50 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-xs font-bold uppercase"

                      />

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Variable / grupo</label>

                      <div className="h-9 px-2.5 flex items-center rounded-lg border border-zinc-200 dark:border-white/10 text-[10px] font-mono text-muted-foreground truncate">

                        {def.key} · {def.grupo || "Otros"}

                      </div>

                    </div>

                  </div>



                  <div className="flex md:hidden items-center gap-2">

                    <Button variant="outline" size="sm" onClick={() => moveRow(pageStart + index, -1)} className="h-8 text-[10px] uppercase tracking-widest">

                      <ArrowUp size={12} /> Subir

                    </Button>

                    <Button variant="outline" size="sm" onClick={() => moveRow(pageStart + index, 1)} className="h-8 text-[10px] uppercase tracking-widest">

                      <ArrowDown size={12} /> Bajar

                    </Button>

                  </div>



                  <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Unidad</label>

                      <Input

                        value={cfg.unidad}

                        onChange={(e) => updateCfg(def.key, { unidad: e.target.value })}

                        className={cn(selectClass, "h-9")}

                        placeholder="°C, V, %..."

                      />

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Icono</label>

                      <select

                        className={selectClass}

                        value={cfg.icono}

                        onChange={(e) => updateCfg(def.key, { icono: e.target.value })}

                      >

                        {(iconos.length ? iconos.map((icon) => icon.key) : [cfg.icono]).map((icon) => (

                          <option key={icon} value={icon}>

                            {iconos.find((item) => item.key === icon)?.label || icon}

                          </option>

                        ))}

                      </select>

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Tipo de widget</label>

                      <select

                        className={selectClass}

                        value={cfg.tipo}

                        onChange={(e) => updateCfg(def.key, { tipo: e.target.value })}

                      >

                        <option value="auto">Automático (visual actual)</option>

                        {tipos.map((tipo) => (

                          <option key={tipo.key} value={tipo.key}>

                            {tipo.label}

                          </option>

                        ))}

                      </select>

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Formato</label>

                      <select

                        className={selectClass}

                        value={cfg.formato}

                        onChange={(e) => updateCfg(def.key, { formato: e.target.value })}

                      >

                        {(() => {

                          const formatos = Array.isArray(def.formatos) ? def.formatos : [];

                          const opciones = formatos.includes(cfg.formato) ? formatos : [cfg.formato, ...formatos];

                          return opciones.map((formato) => (

                            <option key={formato} value={formato}>

                              {FORMATO_LABELS[formato] || formato}

                            </option>

                          ));

                        })()}

                      </select>

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Tamaño</label>

                      <select

                        className={selectClass}

                        value={cfg.size}

                        onChange={(e) => updateCfg(def.key, { size: e.target.value })}

                      >

                        {(SIZE_OPTIONS.includes(cfg.size) ? SIZE_OPTIONS : [cfg.size, ...SIZE_OPTIONS]).map((size) => (

                          <option key={size} value={size}>

                            {size === "auto" ? "Automático" : size}

                          </option>

                        ))}

                      </select>

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Animación</label>

                      <select

                        className={selectClass}

                        value={cfg.animacion}

                        onChange={(e) => updateCfg(def.key, { animacion: e.target.value })}

                      >

                        <option value="none">Ninguna</option>

                        <option value="pulse">Pulso</option>

                        <option value="scan">Barrido</option>

                        <option value="count">Conteo</option>

                        <option value="alarm">Alarma</option>

                        <option value="glow">Brillo</option>

                        <option value="slide">Deslizamiento</option>

                      </select>

                    </div>

                  </div>



                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

                    <div className="space-y-1 lg:col-span-2">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Pantalla</label>

                      <select

                        className={selectClass}

                        value={cfg.screenId}

                        onChange={(e) => updateCfg(def.key, { screenId: e.target.value })}

                      >

                        {(config.screens || []).map((screen) => (

                          <option key={screen.id} value={screen.id}>

                            {screen.label}

                          </option>

                        ))}

                      </select>

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Orden</label>

                      <Input

                        type="number"

                        value={cfg.order}

                        onChange={(e) => updateCfg(def.key, { order: Number(e.target.value) })}

                        className={cn(selectClass, "h-9")}

                      />

                    </div>

                    <div className="space-y-1">

                      <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground">Variable</label>

                      <div className="h-9 px-2.5 flex items-center rounded-lg border border-zinc-200 dark:border-white/10 text-[10px] font-mono text-muted-foreground truncate">

                        {def.variable || def.key}

                      </div>

                    </div>

                  </div>



                  <details className="group rounded-xl border border-zinc-200 dark:border-white/[0.06] bg-zinc-50/50 dark:bg-white/[0.02] p-3">

                    <summary className="flex items-center gap-2 cursor-pointer text-[9px] font-black uppercase tracking-widest text-brand list-none">

                      <SlidersHorizontal size={12} />

                      Umbrales y alertas visuales

                      <span className="ml-auto text-muted-foreground group-open:rotate-180 transition-transform">⌄</span>

                    </summary>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">

                      {RANGOS.map(({ key, label, color }) => (

                        <div key={key} className="space-y-2">

                          <p className={cn("text-[9px] font-black uppercase tracking-widest", color)}>{label}</p>

                          <div className="flex gap-2">

                            <Input

                              type="number"

                              placeholder="Mín"

                              value={cfg.umbrales[key].min ?? ""}

                              onChange={(e) => updateUmbral(def.key, key, "min", e.target.value)}

                              className="h-9 bg-background dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-xs"

                            />

                            <Input

                              type="number"

                              placeholder="Máx"

                              value={cfg.umbrales[key].max ?? ""}

                              onChange={(e) => updateUmbral(def.key, key, "max", e.target.value)}

                              className="h-9 bg-background dark:bg-zinc-950 border-zinc-200 dark:border-white/10 text-xs"

                            />

                          </div>

                        </div>

                      ))}

                    </div>

                  </details>

                </div>

              )}

            </Card>

          );

        })}

        {rowsFiltradas.length === 0 && (

          <Card className="p-10 text-center text-[10px] font-black uppercase tracking-widest text-muted-foreground bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-white/[0.05] rounded-2xl">

            No hay variables que coincidan con el filtro

          </Card>

        )}

        {rowsFiltradas.length > PAGE_SIZE && (
          <Card className="flex flex-col gap-3 rounded-2xl border-zinc-200 bg-white p-3 dark:border-white/[0.05] dark:bg-zinc-900/40 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              Mostrando {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, rowsFiltradas.length)} de {rowsFiltradas.length}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1}
                className="h-8 w-8 rounded-lg"
              >
                <ChevronLeft size={14} />
              </Button>
              {pageNumbers.map((item) =>
                item < 0 ? (
                  <span key={item} className="px-1 text-[10px] font-black text-muted-foreground">
                    …
                  </span>
                ) : (
                  <Button
                    key={item}
                    type="button"
                    variant={item === page ? "default" : "outline"}
                    size="icon"
                    onClick={() => setPage(item)}
                    className={cn(
                      "h-8 w-8 rounded-lg text-[10px] font-black",
                      item === page && "bg-brand text-white hover:bg-brand/90"
                    )}
                  >
                    {item}
                  </Button>
                )
              )}
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                disabled={page >= totalPages}
                className="h-8 w-8 rounded-lg"
              >
                <ChevronRight size={14} />
              </Button>
            </div>
          </Card>
        )}

      </div>

      <Card className="space-y-3 rounded-2xl border-zinc-200 bg-white p-4 dark:border-white/[0.05] dark:bg-zinc-900/40 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-foreground">
              <GripVertical size={13} className="text-brand" />
              Bandeja de variables
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[8px] text-muted-foreground">
                {rowsTray.length}
              </span>
            </p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Arrastrá una variable a una tarjeta o pestaña de la vista previa. Clic para agregarla o editarla.
            </p>
          </div>
          <div className="flex h-8 items-center gap-2 rounded-lg border border-zinc-200 px-2.5 dark:border-white/10">
            <Search size={12} className="text-muted-foreground" />
            <input
              value={traySearch}
              onChange={(event) => setTraySearch(event.target.value)}
              placeholder="Buscar variable..."
              className="h-7 w-36 bg-transparent text-[10px] text-foreground outline-none placeholder:text-muted-foreground md:w-44"
            />
          </div>
        </div>

        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pr-1">
          {rowsTray.map(({ def, cfg }) => {
            const destino = (config.screens || []).some((screen) => screen.id === cfg.screenId)
              ? cfg.screenId
              : config.screens[0]?.id || "";
            return (
              <button
                key={def.key}
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.setData("application/x-tv-variable", def.key);
                  event.dataTransfer.setData("text/plain", def.key);
                  event.dataTransfer.effectAllowed = "copyMove";
                }}
                onClick={() => {
                  if (!destino) return;
                  if (cfg.visible) setEditorKey(def.key);
                  else addWidgetToScreen(def.key, destino);
                }}
                className={cn(
                  "flex cursor-grab items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-widest transition active:cursor-grabbing",
                  cfg.visible
                    ? "border-brand/40 bg-brand/10 text-brand"
                    : "border-dashed border-zinc-300 text-muted-foreground hover:border-brand/40 hover:text-brand dark:border-white/15"
                )}
                title={`${def.label} · arrastrá a la vista previa`}
              >
                {cfg.visible ? (
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                ) : (
                  <Plus size={10} className="shrink-0" />
                )}
                <span className="max-w-[150px] truncate">{cfg.label || def.label}</span>
              </button>
            );
          })}
          {rowsTray.length === 0 ? (
            <p className="px-1 py-2 text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              Sin coincidencias
            </p>
          ) : null}
        </div>
      </Card>

      <TvPreview
        screens={previewScreens}
        bundle={bundle}
        uid={selectedTv?.uid}
        durationMs={config.slide_duration_ms ?? selectedTv?.slide_duration_ms}
        topbarScale={typeof config.topbar?.scale === 'number' ? config.topbar.scale : 1}
        loading={bundleLoading}
        onRefresh={loadBundle}
        editable
        onReorder={reorderScreenWidgets}
        onLayout={layoutWidget}
        onAddVariable={addWidgetToScreen}
        onRemoveVariable={removeWidget}
        onEdit={setEditorKey}
        onAddScreen={addScreen}
        onRemoveScreen={removeScreen}
        onUpdateDuration={updateDuration}
        onUpdateTopbarScale={updateTopbarScale}
        onUpdateScreenLabel={updateScreenLabel}
      />

      <VariableEditorDrawer
        open={!!editorRow}
        onOpenChange={(open) => {
          if (!open) setEditorKey(null);
        }}
        row={editorRow}
        screens={config.screens || []}
        tipos={tipos}
        iconos={iconos}
        onUpdate={updateCfg}
        onUpdateUmbral={updateUmbral}
        onRemove={removeWidget}
      />

    </div>

  );

}

