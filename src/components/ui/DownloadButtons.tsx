"use client";

import { useEffect, useRef, useState } from "react";
import type { ExportFormat, ExportScale } from "@/lib/wallpaperExport";

export type DownloadLabels = {
  button: string;
  title: string;
  scale: string;
  loading: string;
  close: string;
  error: string;
};

type Props = {
  onExport: (format: ExportFormat, scale: ExportScale) => Promise<void>;
  formats: ExportFormat[];
  scales?: ExportScale[];
  defaultScale?: ExportScale;
  labels: DownloadLabels;
  disabled?: boolean;
};

const FORMAT_LABEL: Record<ExportFormat, string> = {
  svg: "SVG",
  png: "PNG",
  webp: "WebP",
  pdf: "PDF",
};

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-e-transparent"
    />
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
    </svg>
  );
}

export default function DownloadButtons({
  onExport,
  formats,
  scales = [1, 2],
  defaultScale = 1,
  labels,
  disabled = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState<ExportScale>(defaultScale);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [failed, setFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 767px)").matches) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function handleExport(format: ExportFormat) {
    if (busy) return;
    setBusy(format);
    setFailed(false);
    try {
      await onExport(format, scale);
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  const panel = (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-semibold">{labels.title}</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={labels.close}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          ✕
        </button>
      </div>

      {scales.length > 1 && (
        <div className="mb-4">
          <p className="mb-2 text-sm text-neutral-500 dark:text-neutral-400">
            {labels.scale}
          </p>
          <div className="inline-flex rounded-full bg-neutral-100 p-1 dark:bg-[#121212]">
            {scales.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={scale === s}
                onClick={() => setScale(s)}
                className={`h-9 min-w-14 rounded-full px-4 text-sm transition ${
                  scale === s
                    ? "bg-white font-semibold shadow dark:bg-neutral-700"
                    : "text-neutral-500 dark:text-neutral-400"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {formats.map((f) => (
          <li key={f}>
            <button
              type="button"
              onClick={() => handleExport(f)}
              disabled={busy !== null}
              aria-busy={busy === f}
              className="flex h-12 w-full items-center justify-between rounded-xl border border-neutral-200 px-4 text-start transition hover:bg-neutral-50 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-[#121212]"
            >
              <span className="font-medium">{FORMAT_LABEL[f]}</span>
              {busy === f && <Spinner />}
            </button>
          </li>
        ))}
      </ul>

      {failed && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
          {labels.error}
        </p>
      )}
    </>
  );

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled || busy !== null}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-busy={busy !== null}
        aria-label={labels.button}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-neutral-900 px-5 text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {busy ? <Spinner /> : <DownloadIcon />}
        <span>{busy ? labels.loading : labels.button}</span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={labels.title}
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl md:hidden dark:bg-[#1e1e1e]"
          >
            {panel}
          </div>

          <div
            role="dialog"
            aria-label={labels.title}
            className="absolute end-0 top-full z-50 mt-2 hidden w-72 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl md:block dark:border-neutral-700 dark:bg-[#1e1e1e]"
          >
            {panel}
          </div>
        </>
      )}
    </div>
  );
}