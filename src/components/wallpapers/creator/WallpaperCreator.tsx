import { useEffect, useId, useState, type ReactNode } from "react";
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
import { useTranslations } from "@/i18n/context";
import { CheckIcon } from "@/components/icons/base";
import BackArrow from "@/components/icons/BackArrow";
import GridIcon from "@/components/icons/GridIcon";
import ListIcon from "@/components/icons/ListIcon";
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
import {
  ColorPicker,
  PaletteAllContent,
  PaletteAllHeader,
  PaletteContent,
  PaletteHeader,
  PaletteToolbar,
  SPECTRUM_BG,
} from "./ColorPicker";

/* ارتفاعات اللوحات (للهاتف فقط) */
const PALETTE_VH = 55;
const PALETTE_MAX_VH = 90;
const CUSTOM_VH = 50;

/* ---------- Hook: هل الشاشة تابلت أو كمبيوتر (768px فما فوق) ---------- */

function useIsWide() {
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return wide;
}

/* ---------- أزرار صغيرة ---------- */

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

/* عنصر في القائمة الجانبية الرئيسية (زر عريض بسطر كامل) */
function StackItem({
  onClick,
  label,
  value,
  swatch,
}: {
  onClick: () => void;
  label: string;
  value?: string;
  swatch?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl bg-neutral-100 px-3 py-3 text-start transition hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:hover:bg-neutral-800"
    >
      {swatch && (
        <span
          aria-hidden="true"
          className="h-10 w-10 shrink-0 rounded-full border-2 border-black dark:border-white"
          style={{ background: swatch }}
        />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold">{label}</span>
        {value && (
          <span className="truncate text-xs text-neutral-500">{value}</span>
        )}
      </span>
    </button>
  );
}

/* رأس الشريط الجانبي: سهم رجوع + عنوان + علامة صح */
function AsideHeader({
  title,
  onBack,
  onClose,
  backLabel,
  closeLabel,
}: {
  title: string;
  onBack?: () => void;
  onClose?: () => void;
  backLabel: string;
  closeLabel: string;
}) {
  return (
    <div className="grid h-[60px] shrink-0 grid-cols-[2.5rem_1fr_2.5rem] items-center gap-2 border-b border-black/10 px-3 dark:border-white/10">
      <div className="justify-self-start">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            title={backLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
          >
            <BackArrow className="size-5" />
          </button>
        )}
      </div>

      <span className="truncate text-center text-base font-semibold">
        {title}
      </span>

      <div className="justify-self-end">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            title={closeLabel}
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
          >
            <CheckIcon className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- المكوّن الرئيسي ---------- */

export default function WallpaperCreator() {
  const tc = useTranslations();
  const isWide = useIsWide();

  // يضيف بادئة "wallpaper." ويستبدل المتغيرات مثل {min} و{max}
  const t = (key: string, params?: Record<string, string | number>) => {
    let text = tc(`wallpaper.${key}`);
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replace(`{${name}}`, String(value));
      }
    }
    return text;
  };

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
  const [paletteList, setPaletteList] = useState(false);
  const [paletteAll, setPaletteAll] = useState(false);

  const [wInput, setWInput] = useState("1920");
  const [hInput, setHInput] = useState("1080");
  const [hexInput, setHexInput] = useState("#FFFFFF");

  const primary = hsvToHex(hsv.h, hsv.s, hsv.v);
  const secondary = hsvToHex(secondHsv.h, secondHsv.s, secondHsv.v);

  const closeSheet = () => {
    setActiveSheet(null);
    setSheetVh(DEFAULT_SHEET_VH);
    setPaletteAll(false);
  };

  const openPalette = () => {
    setActiveTarget("primary");
    setPaletteAll(false);
    setSheetVh(PALETTE_VH);
    setActiveSheet("palette");
  };

  const openCustom = (target: "primary" | "secondary") => {
    setActiveTarget(target);
    setSheetVh(CUSTOM_VH);
    setActiveSheet("custom");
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

  /* ---------- محتوى كل لوحة (يُستخدم في الهاتف والشريط الجانبي) ---------- */

  const paletteHeaderNode = paletteAll ? (
    <PaletteAllHeader
      onBack={() => setPaletteAll(false)}
      onClose={closeSheet}
      labels={{ back: t("palette"), close: t("close") }}
      currentName={currentName}
    />
  ) : (
    <PaletteHeader
      listView={paletteList}
      onToggleList={() => setPaletteList((v) => !v)}
      onClose={closeSheet}
      labels={{ listView: t("listView"), close: t("close") }}
      currentName={currentName}
    />
  );

  const paletteBody = paletteAll ? (
    <PaletteAllContent tc={tc} onPick={applyPaletteColor} />
  ) : (
    <>
      <PaletteToolbar
        color={activeHex}
        onShowAll={() => setPaletteAll(true)}
        onCustomColor={() => openCustom("primary")}
        onPickScreen={pickFromScreen}
        canUseEyeDropper={canUseEyeDropper}
        labels={{
          customColor: t("customColor"),
          eyeDropper: t("eyeDropper"),
          showAll: t("showAll"),
        }}
      />
      {isWide && (
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => setPaletteList((v) => !v)}
            aria-label={t("listView")}
            aria-pressed={paletteList}
            title={t("listView")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition hover:bg-black/5 dark:text-white dark:hover:bg-white/10"
          >
            {paletteList ? (
              <GridIcon className="size-5" />
            ) : (
              <ListIcon className="size-5" />
            )}
          </button>
        </div>
      )}
      <PaletteContent
        listView={paletteList}
        tc={tc}
        onPick={applyPaletteColor}
      />
    </>
  );

  const customBody = (
    <>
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
    </>
  );

  const styleBody = (
    <>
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
              onClick={() => openCustom("secondary")}
            />
            <span className="font-mono text-xs">{secondary.toUpperCase()}</span>
          </div>
        </div>
      )}
    </>
  );

  const sizeBody = (
    <>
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
    </>
  );

  /* ---------- محتوى الشريط الجانبي (التابلت والكمبيوتر) ---------- */

  const sideTitles: Record<string, string> = {
    palette: paletteAll ? t("showAll") : t("palette"),
    custom: t("customColor"),
    style: t("style"),
    size: t("size"),
  };

  const sideBody = () => {
    if (activeSheet === "palette") return paletteBody;
    if (activeSheet === "custom") return customBody;
    if (activeSheet === "style") return styleBody;
    if (activeSheet === "size") return sizeBody;
    return null;
  };

  const sideBackAction = () => {
    if (activeSheet === "palette" && paletteAll) {
      setPaletteAll(false);
      return;
    }
    closeSheet();
  };

  const sideTitle = activeSheet ? sideTitles[activeSheet] : t("palette");

  return (
    <div
      className={
        isWide
          ? "mx-auto flex w-full max-w-6xl flex-row items-start gap-6 bg-[#FAFAFA] p-5 dark:bg-[#121212]"
          : "mx-auto flex w-full max-w-5xl flex-col gap-4 bg-[#FAFAFA] p-3 pb-32 dark:bg-[#121212] sm:p-5 sm:pb-32"
      }
    >
      {/* المحتوى الرئيسي: المعاينة وزر التنزيل */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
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
      </div>

      {/* الشريط الجانبي: التابلت والكمبيوتر فقط */}
      {isWide && (
        <aside className="sticky top-5 flex h-[calc(100dvh-2.5rem)] w-[340px] shrink-0 flex-col overflow-hidden rounded-2xl border-2 border-black bg-white shadow-xl dark:border-neutral-700 dark:bg-[#1e1e1e] lg:w-[380px]">
          {activeSheet ? (
            <>
              <AsideHeader
                title={sideTitle}
                onBack={sideBackAction}
                onClose={closeSheet}
                backLabel={t("back")}
                closeLabel={t("close")}
              />
              {activeSheet === "palette" && !paletteAll && (
                <div className="shrink-0 border-b border-black/10 px-4 dark:border-white/10">
                  {paletteHeaderNode}
                </div>
              )}
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2">
                {sideBody()}
              </div>
            </>
          ) : (
            <>
              <AsideHeader
                title={sideTitle}
                backLabel={t("back")}
                closeLabel={t("close")}
              />
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                <StackItem
                  onClick={openPalette}
                  label={t("palette")}
                  value={currentName}
                  swatch={activeHex}
                />
                <StackItem
                  onClick={() => setActiveSheet("style")}
                  label={t("style")}
                  value={t(style)}
                />
                <StackItem
                  onClick={() => setActiveSheet("size")}
                  label={t("size")}
                  value={`${w} × ${h}`}
                />
              </div>
            </>
          )}
        </aside>
      )}

      {/* الهاتف: الشريط السفلي + الأوراق السفلية */}
      {!isWide && (
        <>
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center">
            <div className="pointer-events-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-3 border-t-2 border-black bg-white px-4 py-3 dark:border-neutral-700 dark:bg-[#1e1e1e]">
              <ColorCircleButton
                label={t("palette")}
                color={SPECTRUM_BG}
                onClick={openPalette}
              />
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
            maxVh={PALETTE_MAX_VH}
            defaultVh={PALETTE_VH}
            header={paletteHeaderNode}
          >
            {paletteBody}
          </BottomSheet>

          <BottomSheet
            open={activeSheet === "custom"}
            onClose={closeSheet}
            title={t("customColor")}
            closeLabel={t("close")}
            vh={sheetVh}
            onVhChange={setSheetVh}
            defaultVh={CUSTOM_VH}
          >
            {customBody}
          </BottomSheet>

          <BottomSheet
            open={activeSheet === "style"}
            onClose={closeSheet}
            title={t("style")}
            closeLabel={t("close")}
            vh={sheetVh}
            onVhChange={setSheetVh}
          >
            {styleBody}
          </BottomSheet>

          <BottomSheet
            open={activeSheet === "size"}
            onClose={closeSheet}
            title={t("size")}
            closeLabel={t("close")}
            vh={sheetVh}
            onVhChange={setSheetVh}
          >
            {sizeBody}
          </BottomSheet>
        </>
      )}
    </div>
  );
}