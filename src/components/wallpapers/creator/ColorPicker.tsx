import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  wallpaperPalette,
  wallpaperFamilies,
  type PaletteShade,
} from "@/data/wallpaperPalette";
import { hsvToHex } from "@/lib/wallpaperExport";
import AddImageIcon from "@/components/icons/AddImageIcon";
import { CheckIcon } from "@/components/icons/base";
import GridIcon from "@/components/icons/GridIcon";
import ListIcon from "@/components/icons/ListIcon";
import { chunk, clamp01 } from "./utils";

export const SPECTRUM_BG =
  "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)";

const BUBBLE_SIZE = 48;
const BUBBLE_GAP = 80;
const SCREEN_PADDING = 8;

function PreviewBubble({
  x,
  y,
  color,
}: {
  x: number;
  y: number;
  color: string;
}) {
  if (typeof document === "undefined") return null;

  const half = BUBBLE_SIZE / 2;
  const minX = half + SCREEN_PADDING;
  const maxX = window.innerWidth - half - SCREEN_PADDING;
  const minY = half + SCREEN_PADDING;

  const centerX = Math.min(maxX, Math.max(minX, x));
  const centerY = Math.max(minY, y - BUBBLE_GAP);

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[100] h-12 w-12 rounded-full border-[3px] border-neutral-200 shadow-lg ring-1 ring-black/25"
      style={{
        left: centerX,
        top: centerY,
        transform: "translate(-50%, -50%)",
        backgroundColor: color,
      }}
    />,
    document.body,
  );
}

type PickerSurfaceProps = {
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  background: string;
  color: string;
  label: string;
  className?: string;
};

function PickerSurface({
  x,
  y,
  onChange,
  background,
  color,
  label,
  className = "",
}: PickerSurfaceProps) {
  const [dragging, setDragging] = useState(false);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  const syncAnchorFromRect = (nx: number, ny: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setAnchor({
      x: r.left + nx * r.width,
      y: r.top + ny * r.height,
    });
  };

  const update = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const nx = clamp01((clientX - r.left) / r.width);
    const ny = clamp01((clientY - r.top) / r.height);
    onChange(nx, ny);
    setAnchor({
      x: r.left + nx * r.width,
      y: r.top + y * r.height,
    });
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    update(e.clientX, e.clientY);
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging) update(e.clientX, e.clientY);
  };

  const end = () => {
    setDragging(false);
    setAnchor(null);
  };

  const pointStyle = {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
  };

  const activeAnchor =
    anchor ??
    (() => {
      const el = ref.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + x * r.width, y: r.top + y * r.height };
    })();

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuenow={Math.round(x * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      className={`relative touch-none select-none ${className}`}
      style={{ background }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onFocus={() => syncAnchorFromRect(x, y)}
    >
      <div
        className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neutral-200 shadow-md ring-1 ring-black/75 transition-[width,height] duration-150 ${
          dragging ? "h-6 w-6" : "h-4 w-4"
        }`}
        style={{ ...pointStyle, backgroundColor: color }}
      />

      {dragging && activeAnchor && (
        <PreviewBubble
          x={activeAnchor.x}
          y={activeAnchor.y}
          color={color}
        />
      )}
    </div>
  );
}

export function ColorPicker({
  hue,
  sat,
  val,
  onChange,
  labels,
}: {
  hue: number;
  sat: number;
  val: number;
  onChange: (h: number, s: number, v: number) => void;
  labels: { area: string; hue: string };
}) {
  const current = hsvToHex(hue, sat, val);

  return (
    <div className="space-y-4">
      <PickerSurface
        label={labels.area}
        className="h-24 w-full rounded-2xl"
        x={sat}
        y={1 - val}
        color={current}
        background={`linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, hsl(${hue} 100% 50%))`}
        onChange={(x, y) => onChange(hue, x, 1 - y)}
      />
      <PickerSurface
        label={labels.hue}
        className="h-[12px] w-full rounded-full"
        x={hue / 360}
        y={0.5}
        color={hsvToHex(hue, 1, 1)}
        background="linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
        onChange={(x) => onChange(Math.min(359.9, x * 360), sat, val)}
      />
    </div>
  );
}

function Swatch({
  shade,
  label,
  onPick,
}: {
  shade: PaletteShade;
  label: string;
  onPick: (shade: PaletteShade) => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => onPick(shade)}
      className="h-10 w-10 rounded-full border border-black/10 transition hover:scale-110"
      style={{ background: shade.hex }}
    />
  );
}

export function LensButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-black shadow-md transition hover:scale-110 dark:border-white"
      style={{ background: SPECTRUM_BG }}
    >
      <span className="text-xl font-bold leading-none text-white drop-shadow">
        +
      </span>
    </button>
  );
}

export function PaletteHeader({
  listView,
  onToggleList,
  onClose,
  labels,
  currentName,
}: {
  listView: boolean;
  onToggleList: () => void;
  onClose: () => void;
  labels: { listView: string; close: string };
  currentName: string;
}) {
  return (
    <div className="grid h-[60px] grid-cols-[1fr_auto_1fr] items-center px-4">
      <div className="justify-self-start">
        <button
          type="button"
          onClick={onToggleList}
          aria-label={labels.listView}
          aria-pressed={listView}
          title={labels.listView}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
        >
          {listView ? (
            <GridIcon className="size-5" />
          ) : (
            <ListIcon className="size-5" />
          )}
        </button>
      </div>

      <span className="max-w-[10rem] truncate text-center text-base font-semibold">
        {currentName}
      </span>

      <div className="justify-self-end">
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          title={labels.close}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
        >
          <CheckIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function PaletteAllHeader({
  onClose,
  labels,
  currentName,
}: {
  onBack?: () => void;
  onClose: () => void;
  labels: { back: string; close: string };
  currentName: string;
}) {
  return (
    <div className="grid h-[60px] grid-cols-[1fr_auto_1fr] items-center px-4">
      <div className="justify-self-start" />

      <span className="max-w-[10rem] truncate text-center text-base font-semibold">
        {currentName}
      </span>

      <div className="justify-self-end">
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          title={labels.close}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
        >
          <CheckIcon className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function PaletteToolbar({
  color,
  onShowAll,
  onCustomColor,
  onPickScreen,
  canUseEyeDropper,
  onUploadImage,
  labels,
}: {
  color: string;
  onShowAll: () => void;
  onCustomColor: () => void;
  onPickScreen: () => void;
  canUseEyeDropper: boolean;
  onUploadImage: (file: File) => void;
  labels: {
    customColor: string;
    eyeDropper: string;
    showAll: string;
    uploadImage: string;
  };
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center justify-between gap-3 pb-5 pt-4">
      <div className="flex items-center gap-3">
        <LensButton label={labels.customColor} onClick={onCustomColor} />

        {canUseEyeDropper && (
          <button
            type="button"
            onClick={onPickScreen}
            aria-label={labels.eyeDropper}
            title={labels.eyeDropper}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
          >
            ✎
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={labels.uploadImage}
          title={labels.uploadImage}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <AddImageIcon className="size-5" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadImage(file);
            e.target.value = "";
          }}
        />

        <span
          aria-hidden="true"
          className="h-10 w-10 shrink-0 rounded-full border border-black/10"
          style={{ background: color }}
        />
      </div>

      <button
        type="button"
        onClick={onShowAll}
        className="h-10 whitespace-nowrap rounded-full bg-neutral-100 px-4 text-sm text-neutral-700 transition hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        {labels.showAll}
      </button>
    </div>
  );
}

export function PaletteContent({
  listView,
  tc,
  onPick,
}: {
  listView: boolean;
  tc: (key: string) => string;
  onPick: (shade: PaletteShade) => void;
}) {
  const row = (shade: PaletteShade) => (
    <button
      key={shade.key}
      type="button"
      onClick={() => onPick(shade)}
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition hover:bg-black/5 dark:hover:bg-white/10"
    >
      <span
        aria-hidden="true"
        className="h-10 w-10 shrink-0 rounded-full border border-black/10"
        style={{ background: shade.hex }}
      />
      <span className="text-base">{tc(shade.key)}</span>
    </button>
  );

  const swatch = (shade: PaletteShade) => (
    <Swatch
      key={shade.key}
      shade={shade}
      label={tc(shade.key)}
      onPick={onPick}
    />
  );

  if (listView) {
    return <div className="flex flex-col gap-1">{wallpaperPalette.map(row)}</div>;
  }

  return (
    <div className="grid grid-cols-7 justify-items-start gap-2">
      {wallpaperPalette.map(swatch)}
    </div>
  );
}

export function PaletteAllContent({
  tc,
  onPick,
}: {
  tc: (key: string) => string;
  onPick: (shade: PaletteShade) => void;
}) {
  const swatch = (shade: PaletteShade) => (
    <Swatch
      key={shade.key}
      shade={shade}
      label={tc(shade.key)}
      onPick={onPick}
    />
  );

  return (
    <div className="space-y-5 pt-4">
      {wallpaperFamilies.map((family) => (
        <div key={family.key} className="space-y-2">
          {chunk(family.shades, 7).map((rowShades, i) => (
            <div
              key={i}
              className="grid grid-cols-7 justify-items-start gap-2"
            >
              {rowShades.map(swatch)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}