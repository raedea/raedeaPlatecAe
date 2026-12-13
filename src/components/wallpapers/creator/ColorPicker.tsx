// components/wallpapers/creator/ColorPicker.tsx
"use client";

import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  wallpaperPalette,
  wallpaperFamilies,
  type PaletteShade,
} from "@/data/wallpaperPalette";
import { hsvToHex } from "@/lib/wallpaperExport";
import { chunk, clamp01 } from "./utils";

/* ---------- منتقي الألوان المخصص ---------- */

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
  const ref = useRef<HTMLDivElement | null>(null);

  const update = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onChange(
      clamp01((clientX - r.left) / r.width),
      clamp01((clientY - r.top) / r.height),
    );
  };

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    update(e.clientX, e.clientY);
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging) update(e.clientX, e.clientY);
  };

  const end = () => setDragging(false);

  const pointStyle = {
    left: `clamp(0.75rem, ${x * 100}%, calc(100% - 0.75rem))`,
    top: `clamp(0.75rem, ${y * 100}%, calc(100% - 0.75rem))`,
  };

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
    >
      <div
        className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
        style={{ ...pointStyle, backgroundColor: color }}
      />
      {dragging && (
        <div
          className="pointer-events-none absolute z-10 h-16 w-16 rounded-full border-4 border-white shadow-xl"
          style={{
            ...pointStyle,
            backgroundColor: color,
            transform: "translate(-50%, calc(-100% - 3rem))",
          }}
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
        className="h-48 w-full rounded-2xl"
        x={sat}
        y={1 - val}
        color={current}
        background={`linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, hsl(${hue} 100% 50%))`}
        onChange={(x, y) => onChange(hue, x, 1 - y)}
      />
      <PickerSurface
        label={labels.hue}
        className="h-6 w-full rounded-full"
        x={hue / 360}
        y={0.5}
        color={hsvToHex(hue, 1, 1)}
        background="linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)"
        onChange={(x) => onChange(Math.min(359.9, x * 360), sat, val)}
      />
    </div>
  );
}

/* ---------- لوحة الألوان الجاهزة ---------- */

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

export function PaletteContent({
  dir,
  expanded,
  onToggle,
  labels,
  tc,
  currentHex,
  canUseEyeDropper,
  onPick,
  onEyeDropper,
  onCustom,
}: {
  dir: "rtl" | "ltr";
  expanded: boolean;
  onToggle: () => void;
  labels: {
    showAll: string;
    back: string;
    customColor: string;
    eyeDropper: string;
  };
  tc: (key: string) => string;
  currentHex: string;
  canUseEyeDropper: boolean;
  onPick: (shade: PaletteShade) => void;
  onEyeDropper: () => void;
  onCustom: () => void;
}) {
  const renderSwatch = (shade: PaletteShade) => (
    <Swatch
      key={shade.key}
      shade={shade}
      label={tc(shade.key)}
      onPick={onPick}
    />
  );

  return (
    <div className="space-y-4">
      <div dir={dir} className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-sm transition hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
        >
          <span>{expanded ? labels.back : labels.showAll}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <span
            aria-label={currentHex}
            className="h-10 w-10 rounded-full border border-black/10"
            style={{ background: currentHex }}
          />
          {canUseEyeDropper && (
            <button
              type="button"
              onClick={onEyeDropper}
              aria-label={labels.eyeDropper}
              title={labels.eyeDropper}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
            >
              ✎
            </button>
          )}
          <button
            type="button"
            onClick={onCustom}
            aria-label={labels.customColor}
            title={labels.customColor}
            className="relative h-10 w-10 rounded-full border-2 border-black shadow-md transition hover:scale-105 dark:border-white"
            style={{
              background:
                "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)",
            }}
          >
            <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white drop-shadow">
              +
            </span>
          </button>
        </div>
      </div>

      {!expanded ? (
        <div className="grid grid-cols-7 justify-items-center gap-2">
          {wallpaperPalette.map(renderSwatch)}
        </div>
      ) : (
        <div className="space-y-5">
          {wallpaperFamilies.map((family) => (
            <div key={family.key} className="space-y-2">
              {chunk(family.shades, 7).map((row, i) => (
                <div
                  key={i}
                  className="grid grid-cols-7 justify-items-center gap-2"
                >
                  {row.map(renderSwatch)}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}