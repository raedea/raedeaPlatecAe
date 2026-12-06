"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useTranslations } from "@/shims/next";
import DownloadButtons from "@/components/DownloadButtons";
import {
  wallpaperPalette,
  wallpaperFamilies,
  type PaletteShade,
} from "@/data/wallpaperPalette";
import {
  exportWallpaper,
  hsvToHex,
  hexToHsv,
  type ExportFormat,
  type ExportScale,
  type WallpaperConfig,
  type WallpaperStyle,
} from "@/lib/wallpaperExport";

const FORMATS: ExportFormat[] = ["svg", "png", "webp", "pdf"];
const STYLES: WallpaperStyle[] = ["solid", "linear", "radial"];

const MIN_DIM = 100;
const MAX_DIM = 7680;

const DEFAULT_SHEET_VH = 50;
const MAX_SHEET_VH = 93;
const MIN_SHEET_VH = 20;
const CLOSE_SHEET_VH = 25;

type Preset = { key: string; width: number; height: number; label: string };

const PRESETS: Preset[] = [
  { key: "fhd", width: 1920, height: 1080, label: "1920 × 1080 (Full HD 16:9)" },
  { key: "qhd", width: 2560, height: 1440, label: "2560 × 1440 (2K QHD)" },
  { key: "uhd", width: 3840, height: 2160, label: "3840 × 2160 (4K UHD)" },
  { key: "story", width: 1080, height: 1920, label: "1080 × 1920 (Story / Reels 9:16)" },
  { key: "square", width: 1080, height: 1080, label: "1080 × 1080 (Square 1:1)" },
  { key: "og", width: 1200, height: 630, label: "1200 × 630 (Open Graph)" },
];

const ALL_SHADES: PaletteShade[] = [
  ...wallpaperPalette,
  ...wallpaperFamilies.flatMap((f) => f.shades),
];

function hexToRgbTuple(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function findClosestShade(hex: string): PaletteShade | undefined {
  const target = hex.toUpperCase();

  const exact = ALL_SHADES.find((s) => s.hex.toUpperCase() === target);
  if (exact) return exact;

  const [r, g, b] = hexToRgbTuple(target);
  let best: PaletteShade | undefined;
  let bestDist = Infinity;

  for (const shade of ALL_SHADES) {
    const [sr, sg, sb] = hexToRgbTuple(shade.hex);
    const dist = (r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = shade;
    }
  }

  return best;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function parseDim(raw: string): number | null {
  if (raw.trim() === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

function isValidDim(n: number | null): n is number {
  return n !== null && n >= MIN_DIM && n <= MAX_DIM;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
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

function ColorPicker({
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

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-10 rounded-full px-4 text-sm transition ${
        active
          ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:text-neutral-300 dark:hover:bg-neutral-800"
      }`}
    >
      {children}
    </button>
  );
}

function BottomSheet({
  open,
  onClose,
  title,
  closeLabel,
  vh,
  onVhChange,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  vh: number;
  onVhChange: (vh: number) => void;
  children: ReactNode;
}) {
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    setIsDragging(true);
  };

  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const pct = ((window.innerHeight - e.clientY) / window.innerHeight) * 100;
    onVhChange(Math.min(MAX_SHEET_VH, Math.max(MIN_SHEET_VH, pct)));
  };

  const onHandleUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);

    if (vh < CLOSE_SHEET_VH) {
      // إنزال سلس حتى الإغلاق بدلاً من الاختفاء المفاجئ
      onVhChange(0);
      window.setTimeout(onClose, 300);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      aria-modal="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-md flex-col rounded-t-2xl border-2 border-b-0 border-black bg-white shadow-xl dark:border-neutral-700 dark:bg-[#1e1e1e] ${
          isDragging ? "" : "transition-[height] duration-300 ease-out"
        }`}
        style={{ height: `${vh}vh` }}
      >
        <div
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          className="flex cursor-grab touch-none justify-center py-3"
          aria-hidden="true"
        >
          <span className="h-1.5 w-12 rounded-full bg-neutral-300 dark:bg-neutral-600" />
        </div>

        <div className="flex items-center justify-between px-4 pb-3">
          <h3 className="text-sm font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {closeLabel}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6">{children}</div>
      </div>
    </div>
  );
}

function ColorCircleButton({
  color,
  onClick,
  label,
  showPlus = false,
}: {
  color: string;
  onClick: () => void;
  label: string;
  showPlus?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="relative h-10 w-10 rounded-full border-2 border-black shadow-md transition hover:scale-105 dark:border-white"
      style={{ background: color }}
    >
      {showPlus && (
        <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-white drop-shadow">
          +
        </span>
      )}
    </button>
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

function ChevronButton({
  expanded,
  label,
  onClick,
}: {
  expanded: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className="flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-sm transition hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
    >
      <span>{label}</span>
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
  );
}

function PaletteContent({
  labels,
  tc,
  currentName,
  onPick,
}: {
  labels: { showAll: string; back: string };
  tc: (key: string) => string;
  currentName: string;
  onPick: (shade: PaletteShade) => void;
}) {
  const [expanded, setExpanded] = useState(false);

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
      <div className="flex items-center justify-center gap-3">
        <span className="text-base font-semibold">{currentName}</span>
        <ChevronButton
          expanded={expanded}
          label={expanded ? labels.back : labels.showAll}
          onClick={() => setExpanded((v) => !v)}
        />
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

export default function WallpaperCreator() {
  const t = useTranslations("wallpaper");
  const tc = useTranslations();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gradId = `wp-grad-${uid}`;

  const [style, setStyle] = useState<WallpaperStyle>("solid");
  const [hsv, setHsv] = useState({ h: 0, s: 0, v: 1 });
  const [secondHsv, setSecondHsv] = useState({ h: 45, s: 0.7, v: 0.7 });

  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 1920,
    height: 1080,
  });

  const [activeSheet, setActiveSheet] = useState<
    null | "palette" | "custom" | "size" | "style"
  >(null);
  const [sheetVh, setSheetVh] = useState(DEFAULT_SHEET_VH);
  const [activeTarget, setActiveTarget] = useState<"primary" | "secondary">("primary");

  const [wInput, setWInput] = useState("1920");
  const [hInput, setHInput] = useState("1080");
  const [hexInput, setHexInput] = useState("#FFFFFF");

  const primary = hsvToHex(hsv.h, hsv.s, hsv.v);
  const secondary = hsvToHex(secondHsv.h, secondHsv.s, secondHsv.v);

  const closeSheet = () => {
    setActiveSheet(null);
    setSheetVh(DEFAULT_SHEET_VH);
  };

  const currentHsv = activeTarget === "primary" ? hsv : secondHsv;
  const setCurrentHsv = (v: { h: number; s: number; v: number }) =>
    activeTarget === "primary" ? setHsv(v) : setSecondHsv(v);

  useEffect(() => {
    setHexInput(
      (activeTarget === "primary" ? primary : secondary).toUpperCase(),
    );
  }, [primary, secondary, activeTarget]);

  const applyHex = (raw: string) => {
    const clean = raw.replace(/[^0-9a-fA-F]/g, "").slice(0, 6);
    setHexInput("#" + clean.toUpperCase());
    if (clean.length === 6) {
      const parsed = hexToHsv(`#${clean}`);
      if (parsed) setCurrentHsv(parsed);
    }
  };

  const applyPaletteColor = (shade: PaletteShade) => {
    const parsed = hexToHsv(shade.hex);
    if (!parsed) return;
    if (activeTarget === "primary") setHsv(parsed);
    else setSecondHsv(parsed);
  };

  const activeHex = (activeTarget === "primary" ? primary : secondary).toUpperCase();
  const currentShade = findClosestShade(activeHex);
  const currentName = currentShade ? tc(currentShade.key) : activeHex;

  const canUseEyeDropper =
    typeof window !== "undefined" && "EyeDropper" in window;

  const pickFromScreen = async () => {
    if (!canUseEyeDropper) return;
    try {
      // @ts-expect-error EyeDropper غير مُعرَّف في أنواع TypeScript القياسية
      const result = await new window.EyeDropper().open();
      const parsed = hexToHsv(result.sRGBHex);
      if (parsed) setCurrentHsv(parsed);
    } catch {
      /* أُلغي السحب */
    }
  };

  const wValid = isValidDim(parseDim(wInput));
  const hValid = isValidDim(parseDim(hInput));

  const applySize = (w: number, h: number) => {
    setSize({ width: w, height: h });
    setWInput(String(w));
    setHInput(String(h));
  };

  const onWidthChange = (raw: string) => {
    setWInput(raw);
    const n = parseDim(raw);
    if (isValidDim(n)) setSize((s) => ({ ...s, width: n }));
  };

  const onHeightChange = (raw: string) => {
    setHInput(raw);
    const n = parseDim(raw);
    if (isValidDim(n)) setSize((s) => ({ ...s, height: n }));
  };

  const { width: w, height: h } = size;
  const fill = style === "solid" ? primary : `url(#${gradId})`;

  const config: WallpaperConfig = {
    width: w,
    height: h,
    style,
    color: primary,
    color2: style === "solid" ? primary : secondary,
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 bg-[#FAFAFA] p-3 pb-32 dark:bg-[#121212] sm:p-5 sm:pb-32">
      <div className="flex flex-col gap-4 rounded-2xl border-2 border-black bg-[#FFFFFF] p-4 dark:border-neutral-700 dark:bg-[#1e1e1e]">
        <div className="flex items-center justify-center rounded-xl bg-neutral-100 p-3 dark:bg-[#121212]">
          <svg
            width={w}
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            role="img"
            aria-label={t("preview")}
            className="block h-auto max-h-[45vh] rounded-lg shadow-lg"
            style={{ width: `min(100%, calc(45vh * ${w / h}))` }}
          >
            {style === "linear" && (
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor={primary} />
                  <stop offset="1" stopColor={secondary} />
                </linearGradient>
              </defs>
            )}
            {style === "radial" && (
              <defs>
                <radialGradient id={gradId} cx="0.5" cy="0.5" r="0.75">
                  <stop offset="0" stopColor={primary} />
                  <stop offset="1" stopColor={secondary} />
                </radialGradient>
              </defs>
            )}
            <rect width={w} height={h} fill={fill} />
          </svg>
        </div>

        <DownloadButtons
          formats={FORMATS}
          scales={[1, 2]}
          defaultScale={2}
          onExport={(format: ExportFormat, scale: ExportScale) =>
            exportWallpaper(config, format, scale)
          }
          labels={{
            button: t("download"),
            title: t("downloadTitle"),
            scale: t("scale"),
            loading: t("loading"),
            close: t("close"),
            error: t("error"),
          }}
        />
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center">
        <div className="pointer-events-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-3 border-t-2 border-black bg-white px-4 py-3 dark:border-neutral-700 dark:bg-[#1e1e1e]">
          <ColorCircleButton
            label={t("palette")}
            color={primary}
            onClick={() => {
              setActiveTarget("primary");
              setActiveSheet("palette");
            }}
          />
          <ColorCircleButton
            label={t("customColor")}
            color="conic-gradient(red, yellow, lime, cyan, blue, magenta, red)"
            showPlus
            onClick={() => {
              setActiveTarget("primary");
              setActiveSheet("custom");
            }}
          />
          <span className="font-mono text-xs text-neutral-700 dark:text-neutral-300">
            {primary.toUpperCase()}
          </span>
          <Chip active={false} onClick={() => setActiveSheet("style")}>
            {t("style")}: {t(style)}
          </Chip>
          <Chip active={false} onClick={() => setActiveSheet("size")}>
            {t("size")}: {w} × {h}
          </Chip>
        </div>
      </div>

      <BottomSheet
        open={activeSheet === "palette"}
        onClose={closeSheet}
        title={t("palette")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
      >
        <PaletteContent
          labels={{ showAll: t("showAll"), back: t("back") }}
          tc={tc}
          currentName={currentName}
          onPick={applyPaletteColor}
        />
      </BottomSheet>

      <BottomSheet
        open={activeSheet === "custom"}
        onClose={closeSheet}
        title={t("customColor")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
      >
        {style !== "solid" && (
          <div className="mb-4 flex gap-2">
            <Chip
              active={activeTarget === "primary"}
              onClick={() => setActiveTarget("primary")}
            >
              {t("primaryColor")}
            </Chip>
            <Chip
              active={activeTarget === "secondary"}
              onClick={() => setActiveTarget("secondary")}
            >
              {t("secondaryColor")}
            </Chip>
          </div>
        )}

        <ColorPicker
          hue={currentHsv.h}
          sat={currentHsv.s}
          val={currentHsv.v}
          onChange={(h, s, v) => setCurrentHsv({ h, s, v })}
          labels={{ area: t("pickerLabel"), hue: t("hueLabel") }}
        />

        <div className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 items-center rounded-full border border-neutral-300 bg-neutral-50 px-3 dark:border-neutral-600 dark:bg-[#2a2a2a]">
            <span className="text-neutral-500">#</span>
            <input
              value={hexInput.replace("#", "")}
              onChange={(e) => applyHex(e.target.value)}
              maxLength={6}
              dir="ltr"
              aria-label="HEX"
              className="h-10 w-full bg-transparent px-2 font-mono text-sm uppercase outline-none"
            />
          </div>
          {canUseEyeDropper && (
            <button
              type="button"
              onClick={pickFromScreen}
              aria-label={t("eyeDropper")}
              title={t("eyeDropper")}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
            >
              ✎
            </button>
          )}
        </div>
      </BottomSheet>

      <BottomSheet
        open={activeSheet === "style"}
        onClose={closeSheet}
        title={t("style")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
      >
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Chip key={s} active={style === s} onClick={() => setStyle(s)}>
              {t(s)}
            </Chip>
          ))}
        </div>
        {style !== "solid" && (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-neutral-500">{t("secondaryColor")}</p>
            <div className="flex items-center gap-3">
              <ColorCircleButton
                label={t("secondaryColor")}
                color={secondary}
                onClick={() => {
                  setActiveTarget("secondary");
                  setActiveSheet("custom");
                }}
              />
              <span className="font-mono text-xs">{secondary.toUpperCase()}</span>
            </div>
          </div>
        )}
      </BottomSheet>

      <BottomSheet
        open={activeSheet === "size"}
        onClose={closeSheet}
        title={t("size")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
      >
        <div className="flex flex-col gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => applySize(p.width, p.height)}
              className={`rounded-xl px-4 py-3 text-start text-sm transition ${
                size.width === p.width && size.height === p.height
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "bg-neutral-100 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-700">
          <p className="text-sm font-semibold">{t("customSize")}</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs">
              {t("width")}
              <input
                type="number"
                inputMode="numeric"
                min={MIN_DIM}
                max={MAX_DIM}
                value={wInput}
                onChange={(e) => onWidthChange(e.target.value)}
                aria-invalid={!wValid}
                className={`h-10 rounded-lg border px-3 font-mono text-sm outline-none ${
                  wValid
                    ? "border-neutral-300 dark:border-neutral-600"
                    : "border-red-500"
                } bg-white dark:bg-[#2a2a2a]`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              {t("height")}
              <input
                type="number"
                inputMode="numeric"
                min={MIN_DIM}
                max={MAX_DIM}
                value={hInput}
                onChange={(e) => onHeightChange(e.target.value)}
                aria-invalid={!hValid}
                className={`h-10 rounded-lg border px-3 font-mono text-sm outline-none ${
                  hValid
                    ? "border-neutral-300 dark:border-neutral-600"
                    : "border-red-500"
                } bg-white dark:bg-[#2a2a2a]`}
              />
            </label>
          </div>
          <p className="text-xs text-neutral-500">
            {t("sizeRange", { min: MIN_DIM, max: MAX_DIM })}
          </p>
        </div>
      </BottomSheet>
    </div>
  );
}