"use client";

// أداة تحويل الصيغة، وتصدّر أيضاً الهيكل المشترك (الرفع والمعاينة واللوحة) لبقية الأدوات
import { useEffect, useRef, useState, type ReactNode } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import AddImageIcon from "@/components/icons/AddImageIcon";
import { useTranslations } from "@/i18n/context";
import {
  ImageError,
  canvasToBlob,
  context2d,
  createCanvas,
  downloadBlob,
  loadImageFile,
  releaseCanvas,
  supportsWebp,
  type SourceImage,
} from "@/lib/imageExport";
import { ACCEPT, FORMATS, FORMAT_INFO, fitWithin, formatBytes, outputName, type ImageFormat } from "./utils";

export type ExportResult = { blob: Blob; name: string; notice?: string };

const SHEET_VH = 55;

export function useImageText() {
  const t = useTranslations();
  return (key: string) => t(`images.${key}`);
}

export function useImageTool(initial: ImageFormat = "png") {
  const t = useImageText();
  const [source, setSource] = useState<SourceImage | null>(null);
  const [format, setFormat] = useState<ImageFormat>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => () => releaseCanvas(source?.canvas), [source]);
  // إزالة التنبيه القديم عند تغيير الصيغة
  useEffect(() => setError(""), [format]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (err) {
      console.error(err);
      setError(t(`errors.${err instanceof ImageError ? err.code : "unknown"}`));
    } finally {
      setBusy(false);
    }
  };

  const open = (file: File) =>
    run(async () => {
      const next = await loadImageFile(file);
      if (!alive.current) return releaseCanvas(next.canvas);
      setSource(next);
      if (next.capped) setNotice(t("capped"));
    });

  const save = (make: (source: SourceImage) => Promise<ExportResult>) => {
    if (!source || busy) return;
    return run(async () => {
      const result = await make(source);
      downloadBlob(result.blob, result.name);
      setNotice(`${result.notice ? result.notice + " " : ""}${t("saved")} ${formatBytes(result.blob.size)}`);
    });
  };

  return { source, format, setFormat, busy, error, notice, open, save };
}

export function Option({ active, onClick, disabled, children }: { active?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={`h-10 rounded-full px-4 text-sm transition disabled:opacity-40 ${
        active
          ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
          : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-[#2a2a2a] dark:text-neutral-300 dark:hover:bg-neutral-800"
      }`}
    >
      {children}
    </button>
  );
}

export function Slider({ label, value, min, max, unit = "", onChange }: { label: string; value: number; min: number; max: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="flex justify-between">
        <span>{label}</span>
        <span dir="ltr" className="text-neutral-500">{value}{unit}</span>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 w-full accent-neutral-900 dark:accent-white" />
    </label>
  );
}

function useIsWide() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

/** معاينة مصغّرة، مع دالة اختيارية لتعديل البكسلات */
function Preview({ canvas, edit, label }: { canvas: HTMLCanvasElement; edit?: (image: ImageData) => ImageData; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const size = fitWithin(canvas.width, canvas.height, 900, 810_000);
    const copy = createCanvas(size.width, size.height);
    context2d(copy).drawImage(canvas, 0, 0, size.width, size.height);
    small.current = copy;
    return () => releaseCanvas(copy);
  }, [canvas]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const from = small.current;
      const to = ref.current;
      if (!from?.width || !to) return;
      to.width = from.width;
      to.height = from.height;
      const ctx = context2d(to);
      ctx.drawImage(from, 0, 0);
      if (edit) ctx.putImageData(edit(ctx.getImageData(0, 0, to.width, to.height)), 0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [canvas, edit]);

  return <canvas ref={ref} role="img" aria-label={label} className="block h-auto max-h-[45vh] w-auto max-w-full rounded-lg shadow-lg" />;
}

export function ImageToolShell({
  tool,
  settings,
  onExport,
  edit,
  formats = FORMATS,
}: {
  tool: ReturnType<typeof useImageTool>;
  settings?: ReactNode;
  onExport: (source: SourceImage) => Promise<ExportResult>;
  edit?: (image: ImageData) => ImageData;
  formats?: ImageFormat[];
}) {
  const t = useImageText();
  const tc = useTranslations();
  const isWide = useIsWide();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [vh, setVh] = useState(SHEET_VH);
  const [webp] = useState(() => typeof document === "undefined" || supportsWebp());
  const { source, format, setFormat, busy, error, notice } = tool;

  const pick = () => !busy && input.current?.click();
  const close = () => {
    setOpen(false);
    setVh(SHEET_VH);
  };

  // الصيغ أولاً ثم إعدادات الأداة
  const panel = (
    <div className="flex flex-col gap-5 pt-2">
      <div>
        <p className="mb-2 text-sm font-semibold">{t("format")}</p>
        <div className="flex flex-wrap gap-2">
          {formats.map((f) => (
            <Option key={f} active={format === f} disabled={f === "webp" && !webp} onClick={() => setFormat(f)}>
              {FORMAT_INFO[f].label}
            </Option>
          ))}
        </div>
        {!webp && <p className="mt-2 text-xs text-neutral-500">{t("noWebp")}</p>}
        {format === "jpeg" && <p className="mt-2 text-xs text-neutral-500">{t("jpegWhite")}</p>}
      </div>
      {settings && <div className="flex flex-col gap-4 border-t border-neutral-200 pt-4 dark:border-neutral-700">{settings}</div>}
    </div>
  );

  return (
    <div
      className={
        isWide
          ? "mx-auto flex w-full flex-row items-stretch gap-6 bg-[#FAFAFA] dark:bg-[#121212]"
          : "mx-auto flex w-full flex-col gap-4 bg-[#FAFAFA] p-3 pb-32 dark:bg-[#121212] sm:p-5 sm:pb-32"
      }
    >
      {isWide && (
        <aside className="sticky top-0 flex max-h-dvh w-[340px] shrink-0 flex-col self-start overflow-y-auto bg-white p-4 dark:bg-[#1e1e1e]">
          {panel}
        </aside>
      )}

      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) tool.open(file);
          e.target.value = "";
        }}
      />

      <div className={isWide ? "flex min-w-0 flex-1 flex-col gap-4 p-5" : "flex flex-col gap-4"}>
        <div className="flex flex-col gap-4 rounded-2xl border-2 border-black bg-white p-4 dark:border-neutral-700 dark:bg-[#1e1e1e]">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file && !busy) tool.open(file);
            }}
            className="flex min-h-64 items-center justify-center rounded-xl bg-neutral-100 p-3 dark:bg-[#121212]"
          >
            {source ? (
              <Preview canvas={source.canvas} edit={edit} label={t("preview")} />
            ) : (
              <button type="button" onClick={pick} disabled={busy} className="flex flex-col items-center gap-3 p-6 text-center">
                <AddImageIcon className="size-10" />
                <span className="font-semibold">{busy ? t("loading") : t("choose")}</span>
                <span className="text-xs text-neutral-500">PNG, JPEG, WebP, HEIC</span>
              </button>
            )}
          </div>

          {source && (
            <>
              <p className="text-sm text-neutral-500">
                <bdi>{source.width} × {source.height}</bdi>، <bdi>{formatBytes(source.file.size)}</bdi>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => tool.save(onExport)}
                  disabled={busy}
                  aria-busy={busy}
                  className="h-11 rounded-full bg-neutral-900 px-6 text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
                >
                  {busy ? t("loading") : t("download")}
                </button>
                <Option onClick={pick} disabled={busy}>{t("change")}</Option>
              </div>
            </>
          )}

          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {notice && <p role="status" className="text-sm text-neutral-600 dark:text-neutral-300">{notice}</p>}
        </div>
      </div>

      {!isWide && (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 border-t-2 border-black bg-white px-4 py-3 dark:border-neutral-700 dark:bg-[#1e1e1e]">
            <button
              type="button"
              onClick={pick}
              aria-label={t("choose")}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-black/25 dark:border-white/30"
            >
              <AddImageIcon className="size-5" />
            </button>
            <Option onClick={() => setOpen(true)}>
              {t("settings")}: {FORMAT_INFO[format].label}
            </Option>
          </div>
          <BottomSheet open={open} onClose={close} title={t("settings")} closeLabel={tc("close")} vh={vh} onVhChange={setVh} defaultVh={SHEET_VH}>
            {panel}
          </BottomSheet>
        </>
      )}
    </div>
  );
}

export default function ImageConvert() {
  const t = useImageText();
  const tool = useImageTool("png");
  const [quality, setQuality] = useState(92);

  return (
    <ImageToolShell
      tool={tool}
      settings={tool.format !== "png" && <Slider label={t("quality")} value={quality} min={40} max={100} unit="%" onChange={setQuality} />}
      onExport={async (s) => ({
        blob: await canvasToBlob(s.canvas, tool.format, quality / 100),
        name: outputName(s.file, "converted", tool.format),
      })}
    />
  );
}