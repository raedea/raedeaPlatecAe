import { useState } from "react";
import JSZip from "jszip";
import { GRID, Option, PdfShell, Thumb, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { canvasToBlob } from "@/lib/pdfExport";
import { baseName, createCanvas, deviceLimits, fitWithin, openPdfJs, releaseCanvas } from "@/components/pdf/utils";

export default function PdfToImages() {
  const t = usePdfText();
  const task = useTask();
  const { file, thumbs, open } = usePdfFile(task, true);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [scale, setScale] = useState(2);

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      onFiles={open}
      resetKey={`${file?.name}${file?.size}${format}${scale}`}
      settings={
        <>
          <div className="flex flex-wrap gap-2">
            <Option active={format === "png"} onClick={() => setFormat("png")}>PNG</Option>
            <Option active={format === "jpeg"} onClick={() => setFormat("jpeg")}>JPG</Option>
          </div>
          <p className="text-sm font-semibold">{t("quality")}</p>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3].map((s) => <Option key={s} active={scale === s} onClick={() => setScale(s)}><bdi>{s * 72} DPI</bdi></Option>)}
          </div>
        </>
      }
      onRun={async () => {
        const doc = await openPdfJs(file!);
        try {
          const zip = new JSZip();
          const limit = deviceLimits();
          for (let n = 1; n <= doc.numPages; n++) {
            const page = await doc.getPage(n);
            const wanted = page.getViewport({ scale });
            const dim = fitWithin(wanted.width, wanted.height, limit.side, limit.area);
            const viewport = page.getViewport({ scale: scale * Math.min(1, dim.width / wanted.width) });
            const canvas = createCanvas(Math.floor(viewport.width), Math.floor(viewport.height));
            await page.render({ canvas, viewport }).promise;
            zip.file(`page-${String(n).padStart(3, "0")}.${format === "png" ? "png" : "jpg"}`, await canvasToBlob(canvas, format));
            releaseCanvas(canvas);
          }
          return { blob: await zip.generateAsync({ type: "blob" }), name: `${baseName(file!)}-images.zip` };
        } finally {
          await doc.loadingTask.destroy();
        }
      }}
    >
      <div className={GRID}>
        {thumbs.map((src, i) => <Thumb key={i} src={src} label={`${t("page")} ${i + 1}`} />)}
      </div>
    </PdfShell>
  );
}