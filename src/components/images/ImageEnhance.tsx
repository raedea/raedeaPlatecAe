"use client";

import { useCallback, useEffect, useState } from "react";
import { canvasToBlob, context2d, createCanvas, releaseCanvas } from "@/lib/imageExport";
import { ImageToolShell, Option, Slider, useImageText, useImageTool } from "./ImageConvert";
import { NO_ADJUSTMENTS, applyAdjustments, autoLevels, fitWithin, outputName, type Adjustments } from "./utils";

const CONTROLS: { key: keyof Adjustments; min: number }[] = [
  { key: "brightness", min: -50 },
  { key: "contrast", min: -50 },
  { key: "saturation", min: -100 },
  { key: "sharpness", min: 0 },
];

export default function ImageEnhance() {
  const t = useImageText();
  const tool = useImageTool("jpeg");
  const [values, setValues] = useState(NO_ADJUSTMENTS);
  // التحسين الذكي لا يعمل إلا عند طلبه
  const [levels, setLevels] = useState<[number, number]>();

  const reset = () => {
    setValues(NO_ADJUSTMENTS);
    setLevels(undefined);
  };
  useEffect(reset, [tool.source]);

  const edit = useCallback((image: ImageData) => applyAdjustments(image, values, levels), [values, levels]);

  const toggleSmart = () => {
    if (levels) return setLevels(undefined);
    const source = tool.source;
    if (!source) return;
    const size = fitWithin(source.width, source.height, 600, 360_000);
    const small = createCanvas(size.width, size.height);
    const ctx = context2d(small);
    ctx.drawImage(source.canvas, 0, 0, size.width, size.height);
    setLevels(autoLevels(ctx.getImageData(0, 0, size.width, size.height)));
    releaseCanvas(small);
  };

  return (
    <ImageToolShell
      tool={tool}
      edit={edit}
      settings={
        <>
          <div className="flex flex-wrap gap-2">
            <Option active={!!levels} disabled={!tool.source} onClick={toggleSmart}>{t("smart")}</Option>
            <Option onClick={reset}>{t("reset")}</Option>
          </div>
          {CONTROLS.map(({ key, min }) => (
            <Slider key={key} label={t(key)} value={values[key]} min={min} max={key === "saturation" ? 100 : 50} onChange={(v) => setValues((old) => ({ ...old, [key]: v }))} />
          ))}
        </>
      }
      onExport={async (s) => {
        const out = createCanvas(s.width, s.height);
        try {
          const ctx = context2d(out);
          ctx.drawImage(s.canvas, 0, 0);
          ctx.putImageData(edit(ctx.getImageData(0, 0, s.width, s.height)), 0, 0);
          return { blob: await canvasToBlob(out, tool.format), name: outputName(s.file, "enhanced", tool.format) };
        } finally {
          releaseCanvas(out);
        }
      }}
    />
  );
}