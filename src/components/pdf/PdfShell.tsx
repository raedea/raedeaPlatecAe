import { useEffect, useRef, useState, type ReactNode } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import { useTranslations } from "@/i18n/context";
import { downloadBlob, type Result } from "@/lib/pdfExport";
import { PdfError, formatBytes, isPdf, moveItem, openPdfJs, renderThumbs } from "@/components/pdf/utils";

export function usePdfText() {
  const t = useTranslations();
  return (key: string) => t(`pdf.${key}`);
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

export function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      console.error(err);
      setError(err instanceof PdfError ? err.key : /encrypt|password/i.test(String(err)) ? "errEncrypted" : "errUnknown");
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

/** ملف PDF واحد مع عدد صفحاته، ومصغّراتها عند الطلب */
export function usePdfFile(task: ReturnType<typeof useTask>, withThumbs = false) {
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);

  const open = (files: File[]) =>
    task.run(async () => {
      const next = files.find(isPdf);
      if (!next) throw new PdfError("errType");
      const doc = await openPdfJs(next);
      try {
        const images = withThumbs ? await renderThumbs(doc) : [];
        setFile(next);
        setCount(doc.numPages);
        setThumbs(images);
      } finally {
        await doc.loadingTask.destroy();
      }
    });

  return { file, count, thumbs, open };
}

export function Thumb({ src, label, rotate = 0, selected, onClick, children }: { src: string; label: string; rotate?: number; selected?: boolean; onClick?: () => void; children?: ReactNode }) {
  return (
    <div className={`flex flex-col gap-2 rounded-xl border-2 bg-white p-2 dark:bg-[#1e1e1e] ${selected ? "border-black dark:border-white" : "border-transparent"}`}>
      <button type="button" onClick={onClick} aria-pressed={selected} aria-label={label} className="flex aspect-square items-center justify-center overflow-hidden">
        <img src={src} alt="" draggable={false} style={{ transform: `rotate(${rotate}deg)` }} className="max-h-full max-w-full shadow transition-transform" />
      </button>
      <span className="text-center text-xs text-neutral-500">{label}</span>
      {children}
    </div>
  );
}

export const GRID = "grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";

export function PdfShell({ task, accept = "application/pdf,.pdf", multiple = false, hasFiles, canRun = hasFiles, onFiles, onRun, resetKey, info, settings, children }: {
  task: ReturnType<typeof useTask>;
  accept?: string;
  multiple?: boolean;
  hasFiles: boolean;
  canRun?: boolean;
  onFiles: (files: File[]) => void;
  onRun: () => Promise<Result>;
  /** أي تغيير فيه يلغي النتيجة السابقة */
  resetKey: string;
  info?: ReactNode;
  settings?: ReactNode;
  children?: ReactNode;
}) {
  const t = usePdfText();
  const input = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const [vh, setVh] = useState(55);
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  const { busy, error } = task;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => setResult(null), [resetKey]);

  const pick = () => !busy && input.current?.click();
  const receive = (list: FileList | null) => {
    if (list?.length && !busy) onFiles(Array.from(list));
  };
  const panel = <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5 pt-2">{settings}</fieldset>;

  return (
    <div className={`mx-auto flex w-full bg-[#FAFAFA] dark:bg-[#121212] ${wide ? "flex-row items-stretch gap-6" : "flex-col gap-4 p-3 pb-32 sm:p-5 sm:pb-32"}`}>
      {wide && settings && (
        <aside className="sticky top-0 flex max-h-dvh w-[340px] shrink-0 flex-col self-start overflow-y-auto bg-white p-4 dark:bg-[#1e1e1e]">{panel}</aside>
      )}
      <input ref={input} type="file" accept={accept} multiple={multiple} className="hidden" onChange={(e) => { receive(e.target.files); e.target.value = ""; }} />

      <div className={`flex min-w-0 flex-1 flex-col gap-4 ${wide ? "p-5" : ""}`}>
        <div className="flex flex-col gap-4 rounded-2xl border-2 border-black bg-white p-4 dark:border-neutral-700 dark:bg-[#1e1e1e]">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); receive(e.dataTransfer.files); }}
            className="flex min-h-64 items-center justify-center rounded-xl bg-neutral-100 p-3 dark:bg-[#121212]"
          >
            {hasFiles ? (
              <fieldset disabled={busy} className="w-full min-w-0">{children}</fieldset>
            ) : (
              <button type="button" onClick={pick} disabled={busy} className="flex flex-col items-center gap-3 p-6 text-center">
                <span aria-hidden="true" className="text-4xl">＋</span>
                <span className="font-semibold">{busy ? t("loading") : t("choose")}</span>
              </button>
            )}
          </div>

          {info && <p className="text-sm text-neutral-500">{info}</p>}
          {hasFiles && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || !canRun}
                aria-busy={busy}
                onClick={() => task.run(async () => { setResult(null); setResult(await onRun()); })}
                className="flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-6 text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-neutral-900"
              >
                {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
                {busy ? t("loading") : t("run")}
              </button>
              {result && (
                <Option active onClick={() => downloadBlob(result.blob, result.name)}>
                  {t("download")} (<bdi>{formatBytes(result.blob.size)}</bdi>)
                </Option>
              )}
              <Option onClick={pick} disabled={busy}>{t("add")}</Option>
            </div>
          )}
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t(error)}</p>}
        </div>
      </div>

      {!wide && settings && (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 border-t-2 border-black bg-white px-4 py-3 dark:border-neutral-700 dark:bg-[#1e1e1e]">
            <Option onClick={pick} disabled={busy}>{t("add")}</Option>
            <Option onClick={() => setOpen(true)}>{t("settings")}</Option>
          </div>
          <BottomSheet open={open} onClose={() => { setOpen(false); setVh(55); }} title={t("settings")} closeLabel={t("close")} vh={vh} onVhChange={setVh} defaultVh={55}>
            <div className="overflow-y-auto p-4">{panel}</div>
          </BottomSheet>
        </>
      )}
    </div>
  );
}

/** قائمة ملفات قابلة للترتيب بالسحب أو بالأزرار */
export function FileList_({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const t = usePdfText();
  const from = useRef<number | null>(null);
  return (
    <ul className="flex w-full flex-col gap-2">
      {files.map((f, i) => (
        <li
          key={`${f.name}-${f.lastModified}-${i}`}
          draggable
          onDragStart={() => (from.current = i)}
          onDragEnd={() => (from.current = null)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => from.current !== null && onChange(moveItem(files, from.current, i))}
          className="flex cursor-grab items-center gap-2 rounded-xl bg-white p-2 text-sm dark:bg-[#1e1e1e]"
        >
          <span className="min-w-0 flex-1 truncate"><bdi>{f.name}</bdi></span>
          <Option onClick={() => onChange(moveItem(files, i, i - 1))} disabled={i === 0}><span aria-label={t("up")}>↑</span></Option>
          <Option onClick={() => onChange(moveItem(files, i, i + 1))} disabled={i === files.length - 1}><span aria-label={t("down")}>↓</span></Option>
          <Option onClick={() => onChange(files.filter((_, x) => x !== i))}><span aria-label={t("remove")}>✕</span></Option>
        </li>
      ))}
    </ul>
  );
}