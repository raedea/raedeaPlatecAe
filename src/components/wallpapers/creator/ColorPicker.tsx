// components/wallpapers/creator/ColorPicker.tsx
"use client";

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
import { chunk, clamp01 } from "./utils";

/* قياسات الفقاعة بالبكسل (16px = 1rem) */
const BUBBLE_SIZE = 64; // h-16 w-16
const BUBBLE_GAP = 96; // 6rem فوق الإصبع
const SCREEN_PADDING = 8;

/* ---------- فقاعة المعاينة (عبر Portal فوق كل شيء) ---------- */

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

  // مركز الفقاعة يبقى ثابتاً على بُعد 6rem فوق الإصبع ولا يخرج من حواف الشاشة
  const centerX = Math.min(maxX, Math.max(minX, x));
  const centerY = Math.max(minY, y - BUBBLE_GAP);

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[100] h-16 w-16 rounded-full border-4 border-white shadow-xl"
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
  // إحداثيات الإصبع على الشاشة لوضع الفقاعة على بُعد 6rem فوقه
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(
    null,
  );
  const ref = useRef<HTMLDivElement | null>(null);

  const update = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onChange(
      clamp01((clientX - r.left) / r.width),
      clamp01((clientY - r.top) / r.height),
    );
    setPointer({ x: clientX, y: clientY });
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
    setPointer(null);
  };

  // الدائرة تبقى داخل حدود مساحة اللون وتمشي مع الحافة
  const pointLeft = `clamp(0.75rem, ${x * 100}%, calc(100% - 0.75rem))`;
  const pointTop = `clamp(0.75rem, ${y * 100}%, calc(100% - 0.75rem))`;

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
        style={{ left: pointLeft, top: pointTop, backgroundColor: color }}
      />
      {dragging && pointer && (
        <PreviewBubble x={pointer.x} y={pointer.y} color={color} />
      )}
    </div>
  );
}

// ... rest of the code