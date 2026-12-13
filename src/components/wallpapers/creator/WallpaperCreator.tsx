// components/wallpapers/creator/WallpaperCreator.tsx
"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { useTranslations } from "@/i18n/context";
import { useLocale } from "@/i18n/navigation";
import BottomSheet from "@/components/ui/BottomSheet";
import DownloadButtons from "@/components/ui/DownloadButtons";
import type { PaletteShade } from "@/data/wallpaperPalette";
import {
  exportWallpaper,
  hsvToHex,
  hexToHsv,
  type ExportFormat,
  type ExportScale,
  type WallpaperConfig,
  type WallpaperStyle,
} from "@/lib/wallpaperExport";
import {
  DEFAULT_SHEET_VH,
  FORMATS,
  MAX_DIM,
  MIN_DIM,
  PRESETS,
  STYLES,
  findClosestShade,
  isValidDim,
  parseDim,
} from "./utils";
import { ColorPicker, PaletteContent } from "./ColorPicker";

/* ---------- أيقونات ---------- */

function CheckIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  );
}

function BackIcon({ flip }: { flip: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`transition-transform duration-300 ${flip ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

/* ---------- عناصر صغيرة ---------- */

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
    >
      {children}
    </button>
  );
}

function SheetHeader({
  dir,
  start,
  title,
  end,
}: {
  dir: "rtl" | "ltr";
  start?: ReactNode;
  title?: string;
  end?: ReactNode;
}) {
  return (
    <div
      dir={dir}
      className="flex items-center justify-between gap-2 px-3 pb-3"
    >
      <div className="flex h-10 w-10 items-center justify-center">{start}</div>
      <span className="min-w-0 truncate text-sm font-semibold">{title}</span>
      <div className="flex h-10 w-10 items-center justify-center">{end}</div>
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

/* ---------- المكوّن الرئيسي ---------- */

export default function WallpaperCreator() {
  const t = useTranslations();
  const locale = useLocale();
  const isRtl = locale === "ar";
  const dir: "rtl" | "ltr" = isRtl ? "rtl" : "ltr";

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
  const [paletteExpanded, setPaletteExpanded] = useState(false);

  const [wInput, setWInput] = useState("1920");
  const [hInput, setHInput] = useState("1080");
  const [hexInput, setHexInput] = useState("#FFFFFF");

  const primary = hsvToHex(hsv.h, hsv.s, hsv.v);
  const secondary = hsvToHex(secondHsv.h, secondHsv.s, secondHsv.v);

  const closeSheet = () => {
    setActiveSheet(null);
    setSheetVh(DEFAULT_SHEET_VH);
    setPaletteExpanded(false);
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
  // أسماء الألوان مفاتيح في جذر ملف الترجمة
  const currentName = currentShade ? t(currentShade.key) : activeHex;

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

  const sizeRangeText = t("sizeRange")
    .replace("{min}", String(MIN_DIM))
    .replace("{max}", String(MAX_DIM));

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 bg-[#FAFAFA] p-3 sm:p-5 dark:bg-[#121212]">
      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm dark:bg-[#1e1e1e]">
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

      <BottomSheet
        open={activeSheet === "palette"}
        onClose={closeSheet}
        title={t("palette")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
        dir={dir}
        header={
          <SheetHeader
            dir={dir}
            title={currentName}
            start={
              <IconButton
                label={paletteExpanded ? t("back") : t("showAll")}
                onClick={() => setPaletteExpanded((v) => !v)}
              >
                {paletteExpanded ? <BackIcon flip={isRtl} /> : <ListIcon />}
              </IconButton>
            }
            end={
              <IconButton label={t("close")} onClick={closeSheet}>
                <CheckIcon />
              </IconButton>
            }
          />
        }
      >
        <PaletteContent
          dir={dir}
          expanded={paletteExpanded}
          onToggle={() => setPaletteExpanded((v) => !v)}
          labels={{
            showAll: t("showAll"),
            back: t("back"),
            customColor: t("customColor"),
            eyeDropper: t("eyeDropper"),
          }}
          tc={t}
          currentHex={activeHex}
          canUseEyeDropper={canUseEyeDropper}
          onPick={applyPaletteColor}
          onEyeDropper={pickFromScreen}
          onCustom={() => {
            setActiveSheet("custom");
          }}
        />
      </BottomSheet>

      <BottomSheet
        open={activeSheet === "custom"}
        onClose={closeSheet}
        title={t("customColor")}
        closeLabel={t("close")}
        vh={sheetVh}
        onVhChange={setSheetVh}
        dir={dir}
        header={
          <SheetHeader
            dir={dir}
            end={
              <IconButton label={t("close")} onClick={closeSheet}>
                <CheckIcon />
              </IconButton>
            }
          />
        }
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

        <div dir={dir} className="mt-4 flex items-center gap-2">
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
        dir={dir}
        header={
          <SheetHeader
            dir={dir}
            title={currentName}
            start={
              <IconButton label={t("back")} onClick={closeSheet}>
                <BackIcon flip={isRtl} />
              </IconButton>
            }
            end={
              <IconButton label={t("close")} onClick={closeSheet}>
                <CheckIcon />
              </IconButton>
            }
          />
        }
      >
        <div dir={dir} className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Chip key={s} active={style === s} onClick={() => setStyle(s)}>
              {t(s)}
            </Chip>
          ))}
        </div>
        {style !== "solid" && (
          <div dir={dir} className="mt-5 space-y-3">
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
        dir={dir}
        header={
          <SheetHeader
            dir={dir}
            title={currentName}
            start={
              <IconButton label={t("back")} onClick={closeSheet}>
                <BackIcon flip={isRtl} />
              </IconButton>
            }
            end={
              <IconButton label={t("close")} onClick={closeSheet}>
                <CheckIcon />
              </IconButton>
            }
          />
        }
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
          <p className="text-xs text-neutral-500">{sizeRangeText}</p>
        </div>
      </BottomSheet>
    </div>
  );
}