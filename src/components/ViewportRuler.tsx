import { useEffect, useRef, useState, type ReactNode } from "react";

type DevicePreset = {
  id: string;
  label: string;
  group: "موبايل" | "تابلت" | "ديسكتوب";
  width: number;
  height: number;
};

const PRESETS: DevicePreset[] = [
  { id: "mobile-se", label: "iPhone SE (375 × 667)", group: "موبايل", width: 375, height: 667 },
  { id: "mobile-15", label: "iPhone 15 / 16 (393 × 852)", group: "موبايل", width: 393, height: 852 },
  { id: "mobile-s24", label: "Galaxy S24 (412 × 915)", group: "موبايل", width: 412, height: 915 },

  { id: "tablet-768", label: "Tablet (768 × 1024)", group: "تابلت", width: 768, height: 1024 },
  { id: "tablet-1024", label: "Landscape (1024 × 768)", group: "تابلت", width: 1024, height: 768 },
  { id: "tablet-pro", label: 'iPad Pro 11" (834 × 1194)', group: "تابلت", width: 834, height: 1194 },

  { id: "desktop-1280", label: "Laptop (1280 × 800)", group: "ديسكتوب", width: 1280, height: 800 },
  { id: "desktop-1440", label: "Desktop (1440 × 900)", group: "ديسكتوب", width: 1440, height: 900 },
  { id: "desktop-fhd", label: "Full HD (1920 × 1080)", group: "ديسكتوب", width: 1920, height: 1080 },
];

const GROUPS: Array<"موبايل" | "تابلت" | "ديسكتوب"> = ["موبايل", "تابلت", "ديسكتوب"];

export default function ViewportRuler({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<"full" | "device">("full");
  const [selectedId, setSelectedId] = useState<string>(PRESETS[4].id);
  const [width, setWidth] = useState<number>(PRESETS[4].width);
  const [height, setHeight] = useState<number>(PRESETS[4].height);
  const [scale, setScale] = useState<number>(1);
  const stageRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectPreset = (preset: DevicePreset) => {
    setSelectedId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setMode("device");
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  useEffect(() => {
    if (mode === "full") {
      setScale(1);
      return;
    }

    const calc = () => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const availW = Math.max(120, rect.width - 24);
      const availH = Math.max(120, rect.height - 24);
      const fit = Math.min(availW / width, availH / height, 1);
      setScale(Math.max(0.08, fit));
    };

    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [mode, width, height]);

  const activeLabel =
    mode === "full"
      ? "قياسات: كامل"
      : `قياسات: ${width} × ${height}`;

  const scaledWidth = Math.round(width * scale);
  const scaledHeight = Math.round(height * scale);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] dark:bg-neutral-900">
      {/* شريط علوي بزر قياسات واحد */}
      <div
        dir="rtl"
        className="sticky top-0 z-[70] flex items-center justify-between gap-2 border-b border-black/15 bg-white/95 px-3 py-1.5 text-xs text-black backdrop-blur dark:border-white/15 dark:bg-neutral-900/95 dark:text-white"
      >
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white transition hover:bg-indigo-500"
          >
            <span>{activeLabel}</span>
            <span className="text-[10px] opacity-85">{open ? "▲" : "▼"}</span>
          </button>

          {open && (
            <div className="absolute start-0 mt-1.5 w-72 rounded-xl border border-black/15 bg-white p-2.5 text-black shadow-xl dark:border-white/15 dark:bg-neutral-900 dark:text-white">
              <button
                type="button"
                onClick={() => {
                  setMode("full");
                  setOpen(false);
                }}
                className={`mb-2 flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-right font-bold transition ${
                  mode === "full"
                    ? "bg-indigo-600 text-white"
                    : "bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                }`}
              >
                <span>عرض كامل (Full)</span>
                <span className="text-[11px] opacity-80">100%</span>
              </button>

              {GROUPS.map((group) => (
                <div key={group} className="mb-2">
                  <div className="px-2 py-1 text-[11px] font-bold opacity-60">
                    {group}
                  </div>
                  <div className="space-y-1">
                    {PRESETS.filter((p) => p.group === group).map((p) => {
                      const active = mode === "device" && selectedId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectPreset(p)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-right transition ${
                            active
                              ? "bg-indigo-600 text-white"
                              : "hover:bg-neutral-100 dark:hover:bg-neutral-800"
                          }`}
                        >
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="mt-2 border-t border-black/10 pt-2 dark:border-white/10">
                <div className="mb-1.5 px-1 text-[11px] font-bold opacity-60">
                  مقاس مخصص
                </div>
                <div dir="ltr" className="flex items-center gap-1.5 font-mono">
                  <input
                    type="number"
                    min={200}
                    max={6000}
                    value={width}
                    aria-label="Width"
                    onChange={(e) => {
                      setSelectedId("custom");
                      setMode("device");
                      setWidth(Math.max(200, Math.min(6000, Number(e.target.value) || 375)));
                    }}
                    className="w-20 rounded border border-black/20 bg-neutral-50 px-2 py-1 text-center text-black dark:border-white/20 dark:bg-neutral-800 dark:text-white"
                  />
                  <span className="opacity-60">×</span>
                  <input
                    type="number"
                    min={200}
                    max={6000}
                    value={height}
                    aria-label="Height"
                    onChange={(e) => {
                      setSelectedId("custom");
                      setMode("device");
                      setHeight(Math.max(200, Math.min(6000, Number(e.target.value) || 667)));
                    }}
                    className="w-20 rounded border border-black/20 bg-neutral-50 px-2 py-1 text-center text-black dark:border-white/20 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {mode === "device" && (
          <div className="flex items-center gap-2 font-mono text-[11px] opacity-75">
            <span>{Math.round(scale * 100)}%</span>
            <button
              type="button"
              onClick={() => setMode("full")}
              className="cursor-pointer rounded bg-neutral-200 px-2 py-1 font-sans font-medium text-black hover:bg-neutral-300 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
            >
              إغلاق القياس
            </button>
          </div>
        )}
      </div>

      {/* منطقة عرض الموقع */}
      {mode === "full" ? (
        <div className="flex flex-1 flex-col">{children}</div>
      ) : (
        <div
          ref={stageRef}
          dir="ltr"
          className="flex flex-1 items-center justify-center overflow-hidden bg-neutral-200/70 p-3 dark:bg-neutral-950"
        >
          <div
            style={{
              width: `${scaledWidth}px`,
              height: `${scaledHeight}px`,
            }}
            className="relative shrink-0 overflow-hidden rounded-2xl border-2 border-neutral-500/50 bg-[#FAFAFA] shadow-2xl dark:bg-neutral-900"
          >
            <div
              style={{
                width: `${width}px`,
                height: `${height}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
              className="flex flex-col overflow-y-auto overflow-x-hidden"
            >
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}