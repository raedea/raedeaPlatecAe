import { useEffect, useRef, useState, type ReactNode } from "react";

type DevicePreset = {
  id: string;
  label: string;
  width: number;
  height: number;
};

const PRESETS: DevicePreset[] = [
  { id: "iphone-15-16", label: "iPhone 15 / 16", width: 393, height: 852 },
  { id: "iphone-se", label: "iPhone SE", width: 375, height: 667 },
  { id: "galaxy-s24", label: "Galaxy S24 Ultra", width: 412, height: 915 },
  { id: "ipad-mini", label: "iPad Mini", width: 768, height: 1024 },
  { id: "ipad-landscape-1024", label: "1024 × 768", width: 1024, height: 768 },
  { id: "ipad-pro-11", label: 'iPad Pro 11"', width: 834, height: 1194 },
  { id: "macbook-air", label: 'MacBook Air 13"', width: 1280, height: 800 },
  { id: "desktop-fhd", label: "Desktop FHD", width: 1920, height: 1080 },
];

export default function ViewportRuler({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"full" | "device">("full");
  const [selectedId, setSelectedId] = useState<string>(PRESETS[0].id);
  const [width, setWidth] = useState<number>(PRESETS[0].width);
  const [height, setHeight] = useState<number>(PRESETS[0].height);
  const [scale, setScale] = useState<number>(1);
  const stageRef = useRef<HTMLDivElement>(null);

  const selectPreset = (preset: DevicePreset) => {
    setSelectedId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setMode("device");
  };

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

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] dark:bg-neutral-900">
      {/* شريط قياسات المعاينة */}
      <div
        dir="rtl"
        className="sticky top-0 z-[70] flex flex-wrap items-center justify-between gap-2 border-b border-black/15 bg-white/95 px-3 py-2 text-xs text-black backdrop-blur dark:border-white/15 dark:bg-neutral-900/95 dark:text-white"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMode("full")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 font-bold transition ${
              mode === "full"
                ? "bg-indigo-600 text-white"
                : "bg-neutral-100 text-neutral-800 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
            }`}
          >
            كامل
          </button>

          {PRESETS.map((p) => {
            const active = mode === "device" && selectedId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-neutral-100 text-neutral-800 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {mode === "device" && (
          <div dir="ltr" className="flex items-center gap-1.5 font-mono">
            <input
              type="number"
              min={200}
              max={6000}
              value={width}
              aria-label="Width"
              onChange={(e) => {
                setSelectedId("custom");
                setWidth(Math.max(200, Math.min(6000, Number(e.target.value) || 375)));
              }}
              className="w-16 rounded border border-black/20 bg-neutral-50 px-2 py-1 text-center text-black dark:border-white/20 dark:bg-neutral-800 dark:text-white"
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
                setHeight(Math.max(200, Math.min(6000, Number(e.target.value) || 667)));
              }}
              className="w-16 rounded border border-black/20 bg-neutral-50 px-2 py-1 text-center text-black dark:border-white/20 dark:bg-neutral-800 dark:text-white"
            />
            <span className="ms-1 text-[11px] opacity-70">
              {Math.round(scale * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* منطقة عرض الموقع */}
      {mode === "full" ? (
        <div className="flex flex-1 flex-col">{children}</div>
      ) : (
        <div
          ref={stageRef}
          className="flex flex-1 items-center justify-center overflow-hidden bg-neutral-200/70 p-3 dark:bg-neutral-950"
        >
          <div
            style={{
              width: `${width * scale}px`,
              height: `${height * scale}px`,
            }}
            className="relative overflow-hidden rounded-2xl border-2 border-neutral-500/50 bg-[#FAFAFA] shadow-2xl dark:bg-neutral-900"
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