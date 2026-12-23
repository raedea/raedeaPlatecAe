"use client";

import { useEffect, useState } from "react";
import { ImageError, canvasToBlob, deviceLimits, releaseCanvas, resizeCanvas } from "@/lib/imageExport";
import { ImageToolShell, Option, useImageText, useImageTool } from "./ImageConvert";
import { outputName } from "./utils";

export default function ImageResize() {
  const t = useImageText();
  const tool = useImageTool("png");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [locked, setLocked] = useState(true);
  const source = tool.source;

  const scale = (percent: number) => {
    if (!source) return;
    setWidth(String(Math.max(1, Math.round((source.width * percent) / 100))));
    setHeight(String(Math.max(1, Math.round((source.height * percent) / 100))));
  };
  useEffect(() => scale(100), [source]);

  const change = (side: "w" | "h", raw: string) => {
    (side === "w" ? setWidth : setHeight)(raw);
    const n = Number(raw);
    if (!locked || !source || !(n > 0)) return;
    if (side === "w") setHeight(String(Math.max(1, Math.round((n * source.height) / source.width))));
    else setWidth(String(Math.max(1, Math.round((n * source.width) / source.height))));
  };

  const field = (side: "w" | "h", value: string) => (
    <label className="flex flex-col gap-1 text-xs">
      {t(side === "w" ? "width" : "height")}
      <input
        type="number"
        inputMode="numeric"
        min={1}
        value={value}
        disabled={!source}
        onChange={(e) => change(side, e.target.value)}
        className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 font-mono text-sm dark:border-neutral-600 dark:bg-[#2a2a2a]"
      />
    </label>
  );

  return (
    <ImageToolShell
      tool={tool}
      settings={
        <>
          <div className="grid grid-cols-2 gap-3">
            {field("w", width)}
            {field("h", height)}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={locked} onChange={(e) => setLocked(e.target.checked)} />
            {t("lock")}
          </label>
          <div className="flex flex-wrap gap-2" dir="ltr">
            {[25, 50, 75, 100].map((p) => (
              <Option key={p} disabled={!source} onClick={() => scale(p)}>{p}%</Option>
            ))}
          </div>
        </>
      }
      onExport={async (s) => {
        const w = Math.round(Number(width));
        const h = Math.round(Number(height));
        const { side, area } = deviceLimits();
        if (!(w >= 1 && h >= 1 && w <= side && h <= side && w * h <= area)) throw new ImageError("invalid-size");
        const out = await resizeCanvas(s.canvas, w, h);
        try {
          return {
            blob: await canvasToBlob(out.canvas, tool.format),
            name: outputName(s.file, `${w}x${h}`, tool.format),
            notice: out.fallback ? t("fallback") : undefined,
          };
        } finally {
          releaseCanvas(out.canvas);
        }
      }}
    />
  );
}