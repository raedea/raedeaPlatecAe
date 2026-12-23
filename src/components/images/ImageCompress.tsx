"use client";

import { useState } from "react";
import { compressCanvas } from "@/lib/imageExport";
import { ImageToolShell, Slider, useImageText, useImageTool } from "./ImageConvert";
import { FORMAT_INFO, outputName, type ImageFormat } from "./utils";

// PNG بلا فقدان فلا يفيد معه ضغط الجودة
const LOSSY: ImageFormat[] = ["webp", "jpeg"];

export default function ImageCompress() {
  const t = useImageText();
  const tool = useImageTool("jpeg");
  const [quality, setQuality] = useState(75);
  const [targetKb, setTargetKb] = useState("");

  return (
    <ImageToolShell
      tool={tool}
      formats={LOSSY}
      settings={
        <>
          <Slider label={t("quality")} value={quality} min={20} max={95} unit="%" onChange={setQuality} />
          <label className="flex flex-col gap-1 text-sm">
            {t("target")}
            <input
              type="number"
              inputMode="numeric"
              min={20}
              value={targetKb}
              onChange={(e) => setTargetKb(e.target.value)}
              className="h-10 rounded-lg border border-neutral-300 bg-white px-3 font-mono text-sm dark:border-neutral-600 dark:bg-[#2a2a2a]"
            />
          </label>
        </>
      }
      onExport={async (s) => {
        const kb = Number(targetKb);
        const maxMB = kb > 0 ? kb / 1024 : undefined;
        const out = await compressCanvas(s.canvas, tool.format, quality / 100, maxMB);
        // إذا كان الأصل أصغر وبنفس الصيغة نعيده كما هو
        if (!s.capped && s.file.type === FORMAT_INFO[tool.format].mime && s.file.size <= out.blob.size) {
          return { blob: s.file, name: s.file.name, notice: t("alreadySmall") };
        }
        const missed = maxMB !== undefined && out.blob.size > maxMB * 1024 * 1024;
        return {
          blob: out.blob,
          name: outputName(s.file, "compressed", tool.format),
          notice: out.fallback ? t("fallback") : missed ? t("targetMissed") : out.blob.size >= s.file.size ? t("notSmaller") : undefined,
        };
      }}
    />
  );
}