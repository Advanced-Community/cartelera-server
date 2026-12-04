"use client";

import { useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type DragEvent as ReactDragEvent, type PointerEvent as ReactPointerEvent } from "react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cog,
  Droplet,
  Gauge,
  GripVertical,
  Maximize2,
  Monitor,
  Pause,
  Play,
  Power,
  Percent,
  RefreshCw,
  Snowflake,
  Thermometer,
  Trash2,
  Waves,
  Zap,
  Pencil,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type PreviewUmbralRango = {
  min?: number | string | null;
  max?: number | string | null;
};

export type PreviewUmbrales = {
  normal?: PreviewUmbralRango;
  aviso?: PreviewUmbralRango;
  critico?: PreviewUmbralRango;
};

export type PreviewWidget = {
  key: string;
  label: string;
  unidad?: string;
  icono?: string;
  formato: string;
  tipo?: string;
  size?: string;
  order?: number;
  umbrales?: PreviewUmbrales | null;
  variable?: string;
  telemetria?: boolean;
};

export type PreviewScreen = {
  id: string;
  label: string;
  layout: string;
  widgets: PreviewWidget[];
};

export type MantenimientoBundle = {
  kpis?: Record<string, number>;
  ratio_preventivo_correctivo?: {
    preventivos?: number;
    correctivos?: number;
    pct_preventivo?: number;
  };
  rankings?: {
    equipos_ot?: unknown[];
    equipos_horas?: unknown[];
  };
  listas?: Record<string, unknown[]>;
  serie?: unknown[];
  telemetria?: {
    variables?: Record<
      string,
      {
        valor?: number | string | null;
        unidad?: string;
        fuera_de_rango?: boolean | null;
        maquina?: string;
      }
    >;
  };
};

type Props = {
  screens: PreviewScreen[];
  bundle: MantenimientoBundle | null;
  uid?: string;
  durationMs?: number;
  loading?: boolean;
  onRefresh?: () => void;
  editable?: boolean;
  onReorder?: (screenId: string, fromIndex: number, toIndex: number) => void;
  onResize?: (key: string, size: string) => void;
  onAddVariable?: (key: string, screenId: string, index?: number) => void;
  onRemoveVariable?: (key: string) => void;
  onEdit?: (key: string) => void;
  onAddScreen?: () => void;
  onRemoveScreen?: (screenId: string) => void;
  onUpdateDuration?: (durationMs: number) => void;
  onUpdateScreenLabel?: (screenId: string, label: string) => void;
};

type IconComponent = ComponentType<{
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
}>;

type ToneKey = "normal" | "aviso" | "critico" | "neutral";

type Tone = {
  key: ToneKey;
  text: string;
  bar: string;
  dot: string;
  ring: string;
};

const TONES: Record<ToneKey, Tone> = {
  normal: {
    key: "normal",
    text: "text-emerald-400",
    bar: "bg-emerald-400",
    dot: "bg-emerald-400",
    ring: "hsl(152 76% 48%)",
  },
  aviso: {
    key: "aviso",
    text: "text-amber-400",
    bar: "bg-amber-400",
    dot: "bg-amber-400",
    ring: "hsl(38 92% 55%)",
  },
  critico: {
    key: "critico",
    text: "text-red-400",
    bar: "bg-red-500",
    dot: "bg-red-500",
    ring: "hsl(0 84% 60%)",
  },
  neutral: {
    key: "neutral",
    text: "text-brand",
    bar: "bg-brand",
    dot: "bg-brand",
    ring: "hsl(var(--brand))",
  },
};

const ICONS: Record<string, IconComponent> = {
  activity: Activity,
  cog: Cog,
  droplet: Droplet,
  gauge: Gauge,
  thermometer: Thermometer,
  snowflake: Snowflake,
  waves: Waves,
  zap: Zap,
  power: Power,
  percent: Percent,
  "plug-zap": Zap,
  scaling: Percent,
};

const TIPO_A_KIND: Record<string, string> = {
  kpi: "readout",
  big: "readout",
  card: "readout",
  "big-number": "readout",
  barra: "rail",
  semaforo: "semaforo",
  contador: "contador",
  rail: "rail",
  arc: "arc",
  gauge: "arc",
  segments: "segments",
  tank: "tank",
  ratio: "ratio",
  donut: "ratio",
  line: "line",
  readout: "readout",
  count: "count",
  table: "table",
  lista: "table",
  ranking: "ranking",
  serie: "line",
};

function toNum(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  if (typeof value === "string") return value;
  return "—";
}

function kindOf(widget: PreviewWidget): string {
  if (widget.tipo && widget.tipo !== "auto" && TIPO_A_KIND[widget.tipo]) {
    return TIPO_A_KIND[widget.tipo];
  }
  if (widget.formato && TIPO_A_KIND[widget.formato]) {
    return TIPO_A_KIND[widget.formato];
  }
  return "readout";
}

function iconFor(widget: PreviewWidget): IconComponent {
  return ICONS[(widget.icono || "").toLowerCase()] || Activity;
}

function resolveValue(
  widget: PreviewWidget,
  bundle: MantenimientoBundle | null
): unknown {
  if (!bundle) return null;
  const key = widget.key;
  const variable = widget.variable || key;

  const telemetria = bundle.telemetria?.variables;
  const lectura = telemetria?.[variable] ?? telemetria?.[key];
  if (lectura) return lectura.valor ?? null;

  const kpis = bundle.kpis;
  if (kpis && key in kpis) return kpis[key];
  if (key === "ratio_preventivo_correctivo" || key === "ratio_preventivo") {
    return bundle.ratio_preventivo_correctivo?.pct_preventivo ?? null;
  }
  if (key === "ranking_equipos_ot") return bundle.rankings?.equipos_ot ?? null;
  if (key === "ranking_equipos_horas") return bundle.rankings?.equipos_horas ?? null;
  if (key === "ots_por_dia") return bundle.serie ?? null;
  if (key === "solicitudes_sin_ot") return bundle.listas?.solicitudes_sin_ot ?? null;
  if (key === "ots_abiertas_lista") return bundle.listas?.ots_abiertas ?? null;
  if (key === "ots_activas_lista") return bundle.listas?.ots_activas ?? null;
  if (bundle.listas && key in bundle.listas) return bundle.listas[key];

  return null;
}

function rangeContains(
  rango: PreviewUmbralRango | undefined,
  n: number
): boolean | null {
  const min = toNum(rango?.min);
  const max = toNum(rango?.max);
  if (min === null && max === null) return null;
  return (min === null || n >= min) && (max === null || n <= max);
}

function toneOf(widget: PreviewWidget, value: unknown): Tone {
  const n = toNum(value);
  if (n === null) return TONES.neutral;

  const critico = rangeContains(widget.umbrales?.critico, n);
  if (critico === true) return TONES.critico;
  const aviso = rangeContains(widget.umbrales?.aviso, n);
  if (aviso === true) return TONES.aviso;
  const normal = rangeContains(widget.umbrales?.normal, n);
  if (normal === true) return TONES.normal;
  if (normal === false) return TONES.aviso;
  return TONES.neutral;
}

function pctOf(widget: PreviewWidget, value: unknown): number {
  const n = toNum(value);
  if (n === null) return 0;
  const min = toNum(widget.umbrales?.normal?.min);
  const max = toNum(widget.umbrales?.normal?.max);
  if (min !== null && max !== null && max > min) {
    return clamp(((n - min) / (max - min)) * 100, 0, 100);
  }
  if (n >= 0 && n <= 100) return n;
  return 0;
}

function seriesNumbers(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (typeof item === "number") return item;
    if (item && typeof item === "object") {
      const row = item as Record<string, unknown>;
      return toNum(row.total) ?? toNum(row.valor) ?? toNum(row.value) ?? 0;
    }
    return 0;
  });
}

type Slot = { col: number; row: number };

type GridSpec = {
  columns: number;
  rows: number;
  template: string;
  gap: number;
};

function parseSize(size?: string | null): Slot | null {
  const match = /^(\d+)x(\d+)$/i.exec(String(size || "").trim());
  if (!match) return null;
  return {
    col: clamp(Number(match[1]), 1, 4),
    row: clamp(Number(match[2]), 1, 4),
  };
}

function industrialSlot(index: number, count: number): Slot {
  if (count === 4) {
    return (
      [
        { col: 2, row: 2 },
        { col: 2, row: 2 },
        { col: 2, row: 1 },
        { col: 2, row: 1 },
      ][index] || { col: 2, row: 1 }
    );
  }

  const base =
    [
      { col: 2, row: 2 },
      { col: 1, row: 2 },
      { col: 1, row: 1 },
      { col: 1, row: 1 },
      { col: 2, row: 1 },
      { col: 2, row: 1 },
      { col: 4, row: 1 },
      { col: 4, row: 1 },
    ][index] || { col: 1, row: 1 };

  if (count === 5 && index === 4) return { col: 4, row: 1 };
  if (count >= 7 && index >= 6) return { col: 2, row: 1 };
  return base;
}

function effectiveSlot(
  layout: string,
  index: number,
  count: number,
  size?: string | null
): Slot {
  if (layout === "industrial") {
    const explicit = parseSize(size);
    if (explicit) return explicit;
    return industrialSlot(index, count);
  }
  if (layout === "hud" && index === 0) return { col: 1, row: 2 };
  return { col: 1, row: 1 };
}

function gridFor(layout: string, count: number): GridSpec {
  if (layout === "industrial") {
    return {
      columns: 4,
      rows: count >= 7 ? 4 : 3,
      template: "repeat(4, minmax(0, 1fr))",
      gap: 6,
    };
  }
  if (layout === "grid2") {
    return { columns: 2, rows: 2, template: "repeat(2, minmax(0, 1fr))", gap: 10 };
  }
  if (layout === "grid3") {
    return { columns: 3, rows: 2, template: "repeat(3, minmax(0, 1fr))", gap: 10 };
  }
  if (layout === "table") {
    return { columns: 1, rows: Math.max(count, 1), template: "minmax(0, 1fr)", gap: 10 };
  }
  if (layout === "hud") {
    return { columns: 2, rows: 2, template: "minmax(0, 2fr) minmax(0, 1fr)", gap: 10 };
  }
  return { columns: 2, rows: 2, template: "repeat(2, minmax(0, 1fr))", gap: 10 };
}

function slotStyleFor(
  layout: string,
  index: number,
  count: number,
  size?: string | null
): CSSProperties | undefined {
  if (layout === "industrial") {
    const explicit = parseSize(size);
    const slot = explicit || industrialSlot(index, count);
    return { gridColumn: `span ${slot.col}`, gridRow: `span ${slot.row}` };
  }
  if (layout === "hud" && index === 0) {
    return { gridColumn: "1", gridRow: "1 / span 2" };
  }
  return undefined;
}

function EmptyData() {
  return (
    <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-zinc-600">
      Sin datos
    </p>
  );
}

function Sparkline({ data }: { data: number[] }) {
  const points = data.length > 1 ? data : [0, 0];
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = max - min || 1;
  const width = 100;
  const height = 32;
  const coords = points
    .map((value, index) => {
      const x = (index / Math.max(points.length - 1, 1)) * width;
      const y = height - ((value - min) / span) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-full w-full"
    >
      <polyline
        points={coords}
        fill="none"
        stroke="hsl(var(--brand))"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RankingBody({ rows, primary }: { rows: unknown[]; primary: boolean }) {
  const list = rows.slice(0, primary ? 6 : 4) as Array<Record<string, unknown>>;
  if (list.length === 0) return <EmptyData />;
  const max = Math.max(...list.map((row) => toNum(row.total) ?? 0), 1);

  return (
    <div className="flex w-full flex-col gap-1">
      {list.map((row, index) => {
        const total = toNum(row.total) ?? 0;
        return (
          <div key={index} className="space-y-0.5">
            <div className="flex items-center justify-between gap-2 text-[8px] md:text-[9px]">
              <span className="truncate text-zinc-300">
                {String(row.equipo ?? `#${index + 1}`)}
              </span>
              <span className="shrink-0 font-mono font-bold text-white">{total}</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${(total / max) * 100}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ListBody({ rows, primary }: { rows: unknown[]; primary: boolean }) {
  const list = rows.slice(0, primary ? 6 : 4) as Array<Record<string, unknown>>;
  if (list.length === 0) return <EmptyData />;

  return (
    <div className="flex w-full flex-col divide-y divide-white/5">
      {list.map((row, index) => {
        const principal =
          row.codigo_ot ?? row.equipo ?? row.id ?? `#${index + 1}`;
        const estado = row.estado ?? row.prioridad ?? row.tipo ?? "";
        const descripcion = row.descripcion ?? "";
        return (
          <div key={index} className="flex items-center gap-2 py-1 text-[8px] md:text-[9px]">
            <span className="shrink-0 font-mono font-bold text-brand">
              {String(principal)}
            </span>
            <span className="min-w-0 flex-1 truncate text-zinc-400">
              {String(descripcion)}
            </span>
            {estado ? (
              <span className="shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-zinc-400">
                {String(estado)}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function WidgetBody({
  widget,
  value,
  tone,
  pct,
  primary,
}: {
  widget: PreviewWidget;
  value: unknown;
  tone: Tone;
  pct: number;
  primary: boolean;
}) {
  const kind = kindOf(widget);
  const display = formatValue(value);

  const valueBlock = (
    <div className="flex items-baseline justify-center gap-1">
      <span
        className={cn(
          "font-black leading-none tabular-nums text-white",
          primary ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"
        )}
      >
        {display}
      </span>
      {widget.unidad ? (
        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
          {widget.unidad}
        </span>
      ) : null}
    </div>
  );

  switch (kind) {
    case "rail":
      return (
        <div className="w-full space-y-1.5">
          {valueBlock}
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={cn("h-full rounded-full transition-all", tone.bar)}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[7px] text-zinc-600">
            <span>{formatValue(widget.umbrales?.normal?.min)}</span>
            <span>{formatValue(widget.umbrales?.normal?.max)}</span>
          </div>
        </div>
      );

    case "semaforo":
      return (
        <div className="flex items-center justify-center gap-3">
          <div className="flex flex-col gap-1">
            {(["critico", "aviso", "normal"] as ToneKey[]).map((key) => (
              <span
                key={key}
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  tone.key === key ? TONES[key].dot : "bg-white/10"
                )}
              />
            ))}
          </div>
          {valueBlock}
        </div>
      );

    case "tank":
      return (
        <div className="flex h-full min-h-[46px] w-full items-center gap-3">
          <div className="relative h-full min-h-[46px] w-8 overflow-hidden rounded-md border border-white/20 bg-white/5">
            <div
              className={cn("absolute inset-x-0 bottom-0 transition-all", tone.bar)}
              style={{ height: `${pct}%` }}
            />
          </div>
          <div className="flex-1">{valueBlock}</div>
        </div>
      );

    case "segments":
      return (
        <div className="w-full space-y-1.5">
          {valueBlock}
          <div className="flex gap-0.5">
            {Array.from({ length: 10 }).map((_, index) => {
              const on = index < Math.round(pct / 10);
              return (
                <span
                  key={index}
                  className={cn(
                    "h-2.5 flex-1 rounded-sm",
                    on ? tone.bar : "bg-white/10"
                  )}
                />
              );
            })}
          </div>
        </div>
      );

    case "arc":
    case "ratio":
    case "contador": {
      const radius = 27;
      const circumference = 2 * Math.PI * radius;
      return (
        <div className="flex h-full items-center justify-center">
          <div className={cn("relative", primary ? "h-24 w-24" : "h-16 w-16")}>
            <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke={tone.ring}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - pct / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={cn(
                  "font-black leading-none tabular-nums text-white",
                  primary ? "text-xl" : "text-sm"
                )}
              >
                {display}
              </span>
              {widget.unidad ? (
                <span className="text-[7px] font-bold uppercase text-zinc-500">
                  {widget.unidad}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      );
    }

    case "line":
      return (
        <div className="flex h-full w-full flex-col gap-1">
          <div className="min-h-[28px] flex-1">
            <Sparkline data={seriesNumbers(value)} />
          </div>
          {valueBlock}
        </div>
      );

    case "ranking":
      return <RankingBody rows={Array.isArray(value) ? value : []} primary={primary} />;

    case "table":
      return <ListBody rows={Array.isArray(value) ? value : []} primary={primary} />;

    default:
      return (
        <div className="flex h-full items-center justify-center">{valueBlock}</div>
      );
  }
}

function WidgetCard({
  widget,
  value,
  primary,
}: {
  widget: PreviewWidget;
  value: unknown;
  primary: boolean;
}) {
  const Icon = iconFor(widget);
  const tone = toneOf(widget, value);
  const pct = pctOf(widget, value);
  const kind = kindOf(widget);
  const showUnit =
    widget.unidad && !["readout", "count", "arc", "ratio", "contador"].includes(kind);

  return (
    <div
      className={cn(
        "relative flex h-full w-full min-h-0 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-zinc-900/90 to-zinc-950 p-2.5",
        primary && "border-brand/40 shadow-[0_0_30px_-12px_rgba(184,115,51,0.7)]"
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <Icon
          size={primary ? 16 : 13}
          strokeWidth={2.4}
          className={cn("shrink-0", tone.text)}
        />
        <span className="truncate text-[8px] font-black uppercase tracking-[0.18em] text-zinc-300 md:text-[9px]">
          {widget.label}
        </span>
        {showUnit ? (
          <span className="ml-auto shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wider text-zinc-400">
            {widget.unidad}
          </span>
        ) : null}
      </div>

      <div className="mt-1.5 flex min-h-0 flex-1 flex-col justify-center">
        <WidgetBody
          widget={widget}
          value={value}
          tone={tone}
          pct={pct}
          primary={primary}
        />
      </div>

      {tone.key === "critico" || tone.key === "aviso" ? (
        <span
          className={cn(
            "absolute right-2 top-2 h-1.5 w-1.5 animate-pulse rounded-full",
            tone.dot
          )}
        />
      ) : null}
    </div>
  );
}

function readDragKey(event: ReactDragEvent): string {
  const transfer = event.dataTransfer;
  if (!transfer) return "";
  return transfer.getData("application/x-tv-variable") || transfer.getData("text/plain");
}

function ScreenView({
  screen,
  bundle,
  editable,
  onReorder,
  onResize,
  onAddVariable,
  onRemoveVariable,
  onEdit,
  onDragStateChange,
}: {
  screen: PreviewScreen;
  bundle: MantenimientoBundle | null;
  editable: boolean;
  onReorder?: (screenId: string, fromIndex: number, toIndex: number) => void;
  onResize?: (key: string, size: string) => void;
  onAddVariable?: (key: string, screenId: string, index?: number) => void;
  onRemoveVariable?: (key: string) => void;
  onEdit?: (key: string) => void;
  onDragStateChange?: (active: boolean) => void;
}) {
  const grid = gridFor(screen.layout, screen.widgets.length);
  const gridRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dragRef = useRef<{ index: number; pointerId: number } | null>(null);
  const resizeRef = useRef<{
    index: number;
    pointerId: number;
    startX: number;
    startY: number;
    baseCol: number;
    baseRow: number;
    col: number;
    row: number;
    left: number;
    top: number;
    cellW: number;
    cellH: number;
    mode: "col" | "row" | "both";
  } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [resize, setResize] = useState<{
    index: number;
    col: number;
    row: number;
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const canResize = editable && screen.layout === "industrial" && !!onResize;
  const canAccept = editable && !!onAddVariable;

  useEffect(() => {
    if (!resize) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      resizeRef.current = null;
      setResize(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resize]);

  const indexAtPoint = (x: number, y: number): number | null => {
    for (let i = 0; i < slotRefs.current.length; i += 1) {
      const element = slotRefs.current[i];
      if (!element || !element.isConnected) continue;
      const rect = element.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return i;
    }
    return null;
  };

  const startDrag = (event: ReactPointerEvent, index: number) => {
    if (!editable || !onReorder) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = { index, pointerId: event.pointerId };
    onDragStateChange?.(true);
    setDragging(index);
    setOverIndex(index);
  };

  const moveDrag = (event: ReactPointerEvent) => {
    if (!dragRef.current) return;
    event.preventDefault();
    setOverIndex(indexAtPoint(event.clientX, event.clientY));
  };

  const endDrag = (event: ReactPointerEvent) => {
    const state = dragRef.current;
    if (!state) return;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(state.pointerId);
    } catch {
      /* noop */
    }
    const target = indexAtPoint(event.clientX, event.clientY);
    const frame = gridRef.current?.closest("[data-tv-frame]");
    const frameRect = frame?.getBoundingClientRect();
    const outside = !!frameRect && event.clientY > frameRect.bottom + 2;
    const widget = screen.widgets[state.index];
    dragRef.current = null;
    onDragStateChange?.(false);
    setDragging(null);
    setOverIndex(null);
    if (target !== null && target !== state.index) {
      onReorder?.(screen.id, state.index, target);
    } else if (outside && widget) {
      onRemoveVariable?.(widget.key);
    }
  };

  const startResize = (
    event: ReactPointerEvent,
    index: number,
    widget: PreviewWidget,
    mode: "col" | "row" | "both"
  ) => {
    if (!canResize) return;
    event.preventDefault();
    event.stopPropagation();
    const base = effectiveSlot(screen.layout, index, screen.widgets.length, widget.size);
    const gridElement = gridRef.current;
    const slotElement = slotRefs.current[index];
    if (!gridElement || !slotElement) return;
    const gridRect = gridElement.getBoundingClientRect();
    const slotRect = slotElement.getBoundingClientRect();
    const cellW = (gridRect.width - grid.gap * (grid.columns - 1)) / grid.columns;
    const cellH = (gridRect.height - grid.gap * (grid.rows - 1)) / grid.rows;
    const left = slotRect.left - gridRect.left;
    const top = slotRect.top - gridRect.top;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    resizeRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseCol: base.col,
      baseRow: base.row,
      col: base.col,
      row: base.row,
      left,
      top,
      cellW,
      cellH,
      mode,
    };
    setResize({
      index,
      col: base.col,
      row: base.row,
      left,
      top,
      width: base.col * cellW + (base.col - 1) * grid.gap,
      height: base.row * cellH + (base.row - 1) * grid.gap,
    });
  };

  const moveResize = (event: ReactPointerEvent) => {
    const state = resizeRef.current;
    if (!state) return;
    event.preventDefault();
    const deltaCol = Math.round((event.clientX - state.startX) / Math.max(state.cellW, 1));
    const deltaRow = Math.round((event.clientY - state.startY) / Math.max(state.cellH, 1));
    const col =
      state.mode === "row" ? state.baseCol : clamp(state.baseCol + deltaCol, 1, grid.columns);
    const row =
      state.mode === "col" ? state.baseRow : clamp(state.baseRow + deltaRow, 1, grid.rows);
    state.col = col;
    state.row = row;
    setResize({
      index: state.index,
      col,
      row,
      left: state.left,
      top: state.top,
      width: col * state.cellW + (col - 1) * grid.gap,
      height: row * state.cellH + (row - 1) * grid.gap,
    });
  };

  const endResize = (event: ReactPointerEvent) => {
    const state = resizeRef.current;
    if (!state) return;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(state.pointerId);
    } catch {
      /* noop */
    }
    const widget = screen.widgets[state.index];
    resizeRef.current = null;
    setResize(null);
    if (widget && (state.col !== state.baseCol || state.row !== state.baseRow)) {
      onResize?.(widget.key, `${state.col}x${state.row}`);
    }
  };

  if (screen.widgets.length === 0) {
    return (
      <div
        onDragOver={(event) => {
          if (!canAccept) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDropTarget(0);
        }}
        onDragLeave={(event) => {
          const next = event.relatedTarget as Node | null;
          if (next && event.currentTarget.contains(next)) return;
          setDropTarget(null);
        }}
        onDrop={(event) => {
          if (!canAccept) return;
          event.preventDefault();
          event.stopPropagation();
          const key = readDragKey(event);
          setDropTarget(null);
          if (key) onAddVariable?.(key, screen.id, 0);
        }}
        className={cn(
          "flex h-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition",
          dropTarget === 0
            ? "border-brand bg-brand/10 text-brand"
            : "border-transparent text-zinc-600"
        )}
      >
        <Monitor size={40} strokeWidth={1} className="opacity-30" />
        <p className="text-[9px] font-black uppercase tracking-[0.3em]">
          Sin indicadores configurados
        </p>
        {canAccept ? (
          <p className="text-[8px] font-black uppercase tracking-widest text-brand/70">
            Arrastrá una variable acá
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      ref={gridRef}
      className="relative grid h-full w-full"
      style={{
        gridTemplateColumns: grid.template,
        gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`,
        gap: grid.gap,
      }}
      onDragOver={(event) => {
        if (!canAccept) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
      }}
      onDragLeave={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && event.currentTarget.contains(next)) return;
        setDropTarget(null);
      }}
      onDrop={(event) => {
        if (!canAccept) return;
        event.preventDefault();
        const key = readDragKey(event);
        setDropTarget(null);
        if (key) onAddVariable?.(key, screen.id, screen.widgets.length);
      }}
    >
      {screen.widgets.map((widget, index) => {
        const baseStyle = slotStyleFor(screen.layout, index, screen.widgets.length, widget.size);

        return (
          <div
            key={`${widget.key}-${index}`}
            ref={(element) => {
              slotRefs.current[index] = element;
            }}
            style={baseStyle}
            onClick={(event) => {
              if (editable && event.detail === 3) onEdit?.(widget.key);
            }}
            onDragOver={(event) => {
              if (!canAccept) return;
              event.preventDefault();
              event.stopPropagation();
              event.dataTransfer.dropEffect = "move";
              setDropTarget(index);
            }}
            onDragLeave={(event) => {
              event.stopPropagation();
              const next = event.relatedTarget as Node | null;
              if (next && event.currentTarget.contains(next)) return;
              setDropTarget((current) => (current === index ? null : current));
            }}
            onDrop={(event) => {
              if (!canAccept) return;
              event.preventDefault();
              event.stopPropagation();
              const key = readDragKey(event);
              setDropTarget(null);
              if (key) onAddVariable?.(key, screen.id, index);
            }}
            className={cn(
              "group relative flex min-h-0 min-w-0 rounded-xl transition",
              dragging === index && "opacity-40",
              overIndex === index &&
                dragging !== null &&
                dragging !== index &&
                "ring-2 ring-brand/70 ring-offset-2 ring-offset-black",
              dropTarget === index && "ring-2 ring-brand ring-offset-2 ring-offset-black"
            )}
          >
            <WidgetCard
              widget={widget}
              value={resolveValue(widget, bundle)}
              primary={index === 0 && (screen.layout === "hud" || screen.layout === "industrial")}
            />

            {dropTarget === index ? (
              <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-brand/15">
                <span className="rounded bg-brand px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest text-white">
                  Soltar
                </span>
              </span>
            ) : null}

            {editable ? (
              <button
                type="button"
                onPointerDown={(event) => startDrag(event, index)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClick={(event) => event.stopPropagation()}
                className="absolute left-1 top-1 z-20 flex h-5 w-5 cursor-grab touch-none items-center justify-center rounded bg-black/60 text-zinc-300 opacity-40 transition group-hover:opacity-100 hover:bg-brand hover:text-white active:cursor-grabbing"
                title="Arrastrar para reordenar (soltá fuera de la grilla para quitar)"
              >
                <GripVertical size={11} />
              </button>
            ) : null}

            {canResize ? (
              <>
                <button
                  type="button"
                  onPointerDown={(event) => startResize(event, index, widget, "col")}
                  onPointerMove={moveResize}
                  onPointerUp={endResize}
                  onPointerCancel={endResize}
                  onClick={(event) => event.stopPropagation()}
                  className="absolute -right-1 top-1/2 z-20 flex h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-full bg-black/30 opacity-40 transition hover:bg-black/60 group-hover:opacity-100"
                  title="Ajustar ancho"
                >
                  <span className="h-4 w-0.5 rounded-full bg-white/70" />
                </button>
                <button
                  type="button"
                  onPointerDown={(event) => startResize(event, index, widget, "row")}
                  onPointerMove={moveResize}
                  onPointerUp={endResize}
                  onPointerCancel={endResize}
                  onClick={(event) => event.stopPropagation()}
                  className="absolute -bottom-1 left-1/2 z-20 flex h-3 w-8 -translate-x-1/2 cursor-ns-resize touch-none items-center justify-center rounded-full bg-black/30 opacity-40 transition hover:bg-black/60 group-hover:opacity-100"
                  title="Ajustar alto"
                >
                  <span className="h-0.5 w-4 rounded-full bg-white/70" />
                </button>
                <button
                  type="button"
                  onPointerDown={(event) => startResize(event, index, widget, "both")}
                  onPointerMove={moveResize}
                  onPointerUp={endResize}
                  onPointerCancel={endResize}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                    onResize?.(widget.key, "auto");
                  }}
                  onClick={(event) => event.stopPropagation()}
                  className="absolute bottom-0.5 right-0.5 z-20 flex h-5 w-5 cursor-nwse-resize touch-none items-center justify-center rounded bg-black/60 text-zinc-300 opacity-40 transition group-hover:opacity-100 hover:bg-brand hover:text-white"
                  title="Redimensionar (doble clic para tamaño automático)"
                >
                  <Maximize2 size={10} />
                </button>
              </>
            ) : null}
          </div>
        );
      })}

      {resize ? (
        <div
          className="pointer-events-none absolute z-30 rounded-xl border-2 border-dashed border-brand bg-brand/10"
          style={{
            left: resize.left,
            top: resize.top,
            width: resize.width,
            height: resize.height,
          }}
        >
          <span className="absolute -top-2 right-1 rounded bg-brand px-1.5 py-0.5 font-mono text-[8px] font-black text-white">
            {resize.col}x{resize.row}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function TvPreview({
  screens,
  bundle,
  uid,
  durationMs,
  loading,
  onRefresh,
  editable = false,
  onReorder,
  onResize,
  onAddVariable,
  onRemoveVariable,
  onEdit,
  onAddScreen,
  onRemoveScreen,
  onUpdateDuration,
  onUpdateScreenLabel,
}: Props) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(!editable);
  const [clock, setClock] = useState("");
  const [externalDrag, setExternalDrag] = useState(false);
  const [cardDragging, setCardDragging] = useState(false);
  const [trashOver, setTrashOver] = useState(false);

  const total = screens.length;
  const safeIndex = total > 0 ? index % total : 0;
  const screen = total > 0 ? screens[safeIndex] : null;
  const screensKey = useMemo(() => screens.map((item) => item.id).join("|"), [screens]);

  useEffect(() => {
    const onDragStart = (event: DragEvent) => {
      const types = event.dataTransfer?.types;
      if (!types) return;
      const list = Array.from(types);
      if (list.includes("application/x-tv-variable")) {
        setExternalDrag(true);
      }
    };
    const onDragEnd = () => {
      setExternalDrag(false);
      setTrashOver(false);
    };
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("dragend", onDragEnd);
    document.addEventListener("drop", onDragEnd);
    return () => {
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("dragend", onDragEnd);
      document.removeEventListener("drop", onDragEnd);
    };
  }, []);

  useEffect(() => {
    setIndex(0);
  }, [screensKey]);

  useEffect(() => {
    if (index >= total && total > 0) setIndex(0);
  }, [index, total]);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("es-VE", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!auto || total <= 1) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % total);
    }, Math.max(4000, durationMs || 16000));
    return () => clearInterval(timer);
  }, [auto, total, durationMs]);

  const dots = useMemo(() => screens.map((item, i) => ({ ...item, i })), [screens]);

  const go = (delta: number) => {
    if (total === 0) return;
    setAuto(false);
    setIndex((current) => (current + delta + total) % total);
  };

  return (
    <Card className="space-y-4 overflow-hidden rounded-2xl border-zinc-200 bg-white p-4 dark:border-white/[0.05] dark:bg-zinc-900/40 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-foreground">
            <Monitor size={13} className="text-brand" />
            Vista previa de la cartelera
          </p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Arrastrá para reordenar, redimensioná con los tiradores y soltá abajo para quitar. Triple clic abre el editor de la tarjeta.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onRefresh ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              className="h-8 text-[9px] font-black uppercase tracking-widest"
            >
              <RefreshCw size={12} className={cn(loading && "animate-spin")} />
              Datos
            </Button>
          ) : null}
          <Button
            type="button"
            variant={auto ? "default" : "outline"}
            size="sm"
            onClick={() => setAuto((value) => !value)}
            className={cn(
              "h-8 text-[9px] font-black uppercase tracking-widest",
              auto && "bg-brand text-white hover:bg-brand/90"
            )}
          >
            {auto ? <Pause size={12} /> : <Play size={12} />}
            {auto ? "Auto" : "Manual"}
          </Button>
        </div>
      </div>

      {editable ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-zinc-200 dark:border-white/[0.05] py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {screens.map((item, i) => (
              <div
                key={item.id}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1 text-[9px] font-black uppercase tracking-widest transition",
                  i === safeIndex
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-zinc-200 text-muted-foreground hover:border-brand/40 hover:text-brand dark:border-white/10"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAuto(false);
                    setIndex(i);
                  }}
                  onDragOver={(event) => {
                    if (!onAddVariable) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={(event) => {
                    if (!onAddVariable) return;
                    event.preventDefault();
                    const key = readDragKey(event);
                    setExternalDrag(false);
                    if (key) onAddVariable(key, item.id, item.widgets.length);
                  }}
                  className="truncate"
                >
                  {item.label}
                </button>
                {onUpdateScreenLabel ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const nuevo = prompt("Editar nombre de la pantalla:", item.label);
                      if (nuevo !== null && nuevo.trim()) {
                        onUpdateScreenLabel(item.id, nuevo.trim().toUpperCase());
                      }
                    }}
                    className="hover:text-brand transition-colors ml-0.5"
                    title="Editar nombre"
                  >
                    <Pencil size={11} />
                  </button>
                ) : null}
                {onRemoveScreen && screens.length > 1 ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveScreen(item.id);
                    }}
                    className="hover:text-red-500 transition-colors ml-0.5"
                    title="Eliminar pantalla"
                  >
                    <Trash2 size={11} />
                  </button>
                ) : null}
              </div>
            ))}
            {onAddScreen ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onAddScreen}
                className="h-7 px-3 rounded-full border-dashed border-brand/40 text-brand hover:bg-brand/10 text-[9px] font-black uppercase tracking-widest"
              >
                + Pantalla
              </Button>
            ) : null}
          </div>

          {onUpdateDuration ? (
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Tiempo:</span>
              <select
                value={Math.round((durationMs || 16000) / 1000)}
                onChange={(e) => onUpdateDuration(Number(e.target.value) * 1000)}
                className="bg-background border border-zinc-200 dark:border-white/10 h-7 rounded-lg px-2 text-[9px] font-bold text-foreground focus:outline-none cursor-pointer"
              >
                <option value={8}>8 seg</option>
                <option value={12}>12 seg</option>
                <option value={16}>16 seg</option>
                <option value={20}>20 seg</option>
                <option value={30}>30 seg</option>
                <option value={45}>45 seg</option>
                <option value={60}>60 seg</option>
              </select>
            </div>
          ) : null}
        </div>
      ) : null}

      <div data-tv-frame className="rounded-2xl border-4 border-zinc-800 bg-black p-1.5 shadow-2xl">
        <div className="relative flex aspect-video w-full flex-col overflow-hidden rounded-lg bg-[#050506] text-white">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              <span className="truncate font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                {uid || "TV-MANTENIMIENTO"}
              </span>
            </div>
            <span className="truncate text-[9px] font-black uppercase tracking-[0.25em] text-brand md:text-[10px]">
              {screen?.label || "Sin pantallas"}
            </span>
            <span className="shrink-0 font-mono text-[9px] text-zinc-400">{clock}</span>
          </div>

          <div className="min-h-0 flex-1 p-2.5 md:p-3">
            {screen ? (
              <ScreenView
                screen={screen}
                bundle={bundle}
                editable={editable}
                onReorder={onReorder}
                onResize={onResize}
                onAddVariable={onAddVariable}
                onRemoveVariable={onRemoveVariable}
                onEdit={onEdit}
                onDragStateChange={setCardDragging}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-zinc-600">
                <Monitor size={40} strokeWidth={1} className="opacity-30" />
                <p className="text-[9px] font-black uppercase tracking-[0.3em]">
                  Sin pantallas configuradas
                </p>
              </div>
            )}
          </div>

          {total > 1 ? (
            <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-3 py-1.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => go(-1)}
                className="h-6 w-6 rounded-md text-zinc-500 hover:bg-white/10 hover:text-white"
              >
                <ChevronLeft size={13} />
              </Button>
              <div className="flex items-center gap-1.5">
                {dots.map((item) => (
                  <button
                    key={item.id || item.i}
                    type="button"
                    onClick={() => {
                      setAuto(false);
                      setIndex(item.i);
                    }}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      item.i === safeIndex
                        ? "w-5 bg-brand"
                        : "w-1.5 bg-white/20 hover:bg-white/40"
                    )}
                    aria-label={item.label}
                  />
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => go(1)}
                className="h-6 w-6 rounded-md text-zinc-500 hover:bg-white/10 hover:text-white"
              >
                <ChevronRight size={13} />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {editable && (externalDrag || cardDragging) ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            setTrashOver(true);
          }}
          onDragLeave={() => setTrashOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            const key = readDragKey(event);
            setExternalDrag(false);
            setTrashOver(false);
            if (key) onRemoveVariable?.(key);
          }}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-[9px] font-black uppercase tracking-widest transition",
            trashOver
              ? "border-red-500 bg-red-500/20 text-red-300"
              : "border-red-500/50 bg-red-500/10 text-red-400"
          )}
        >
          <Trash2 size={12} />
          Soltá acá para quitar de la cartelera
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
        <span>
          Pantalla {total > 0 ? safeIndex + 1 : 0} de {total || 0}
        </span>
        {editable ? (
          <span className="flex items-center gap-1.5">
            <GripVertical size={11} className="text-brand" />
            Arrastrá para ordenar o soltá abajo para quitar
            {screen?.layout === "industrial" ? (
              <>
                <Maximize2 size={10} className="ml-1 text-brand" />
                tiradores para tamaño
              </>
            ) : null}
          </span>
        ) : (
          <span>
            {screen?.widgets.length ?? 0} indicadores · {screen?.layout ?? "—"}
          </span>
        )}
      </div>
    </Card>
  );
}
