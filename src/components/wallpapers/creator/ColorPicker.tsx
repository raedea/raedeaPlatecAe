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
import { CheckIcon } from "@/components/icons/base";
import BackArrow from "@/components/icons/BackArrow";
import GridIcon from "@/components/icons/GridIcon";
import ListIcon from "@/components/icons/ListIcon";
import { chunk, clamp01 } from "./utils";

/* خلفية ألوان الطيف المستخدمة في الدوائر الخاصة بالعدسة */
export const SPECTRUM_BG =
  "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)";

/* قياسات الفقاعة بالبكسل (16px = 1rem) */
const BUBBLE_SIZE = 48; // h-12 w-12 (3rem)
const BUBBLE_GAP = 80; // 5rem فوق نقطة السحب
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

  // مركز الفقاعة يبقى ثابتاً على بُعد 5rem فوق نقطة السحب ولا يخرج من الشاشة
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
  // إحداثيات نقطة السحب الفعلية على الشاشة لتثبيت الفقاعة فوقها بـ 5rem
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
      y: r.top + ny * r.height,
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

  // دقة حساب اللون من 0% إلى 100% مع إبقاء الدائرة داخل الحدود دون خروج نصفها للخارج
  const halfRadiusRem = dragging ? 0.75 : 0.5; // 12px عند السحب (h-6)، 8px في الوضع العادي (h-4)
  const pointStyle = {
    left: `clamp(${halfRadiusRem}rem, ${x * 100}%, calc(100% - ${halfRadiusRem}rem))`,
    top: `clamp(${halfRadiusRem}rem, ${y * 100}%, calc(100% - ${halfRadiusRem}rem))`,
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
        className="h-[10px] w-full rounded-full"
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

/* زر العدسة (+): دائرة بخلفية ألوان الطيف وعلامة الزائد داخلها فقط */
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

/* هيدر الصفحة الرئيسية للوحة: تبديل العرض يمين، اسم اللون في المنتصف، علامة الصح يسار */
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
      {/* البداية (يمين في العربية): أيقونة الشبكة / القائمة فقط */}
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

      {/* المنتصف: اسم اللون الحالي */}
      <span className="max-w-[10rem] truncate text-center text-base font-semibold">
        {currentName}
      </span>

      {/* النهاية (يسار في العربية): علامة الصح للإغلاق */}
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

/* هيدر صفحة "عرض الكل": سهم الرجوع يمين، اسم اللون في المنتصف، علامة الصح يسار */
export function PaletteAllHeader({
  onBack,
  onClose,
  labels,
  currentName,
}: {
  onBack: () => void;
  onClose: () => void;
  labels: { back: string; close: string };
  currentName: string;
}) {
  return (
    <div className="grid h-[60px] grid-cols-[1fr_auto_1fr] items-center px-4">
      {/* البداية (يمين في العربية): سهم الرجوع إلى اللوحة الرئيسية */}
      <div className="justify-self-start">
        <button
          type="button"
          onClick={onBack}
          aria-label={labels.back}
          title={labels.back}
          className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
        >
          <BackArrow className="size-5" />
        </button>
      </div>

      {/* المنتصف: اسم اللون الحالي */}
      <span className="max-w-[10rem] truncate text-center text-base font-semibold">
        {currentName}
      </span>

      {/* النهاية (يسار في العربية): علامة الصح للإغلاق */}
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

/* صف الأدوات في الصفحة الرئيسية: العدسة + القلم + اللون الحالي، وزر عرض الكل في الطرف الآخر */
export function PaletteToolbar({
  color,
  onShowAll,
  onCustomColor,
  onPickScreen,
  canUseEyeDropper,
  labels,
}: {
  color: string;
  onShowAll: () => void;
  onCustomColor: () => void;
  onPickScreen: () => void;
  canUseEyeDropper: boolean;
  labels: { customColor: string; eyeDropper: string; showAll: string };
}) {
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

/* محتوى الصفحة الرئيسية: الـ 28 لوناً، أو قائمة بأسماء الألوان عند تفعيل أيقونة القائمة */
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

  // الوضع القائمة: لون واحد في كل سطر مع اسمه
  if (listView) {
    return <div className="flex flex-col gap-1">{wallpaperPalette.map(row)}</div>;
  }

  // الوضع الشبكة الافتراضي: الـ 28 لوناً تبدأ من نفس حافة الأدوات
  return (
    <div className="grid grid-cols-7 justify-items-start gap-2">
      {wallpaperPalette.map(swatch)}
    </div>
  );
}

/* صفحة "عرض الكل": الألوان فقط، مرتبة حسب العائلات، 7 ألوان في كل صف */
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