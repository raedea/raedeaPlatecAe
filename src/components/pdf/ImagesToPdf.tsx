import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { FileList_, Option, PdfShell, Slider, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { canvasToBlob, pdfBlob } from "@/lib/pdfExport";
import { PdfError, context2d, createCanvas, deviceLimits, fitWithin, releaseCanvas } from "@/components/pdf/utils";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const A4: [number, number] = [595.28, 841.89];

export default function ImagesToPdf() {
  const t = usePdfText();
  const task = useTask();
  const [files, setFiles] = useState<File[]>([]);
  const [size, setSize] = useState<"a4" | "fit">("a4");
  const [margin, setMargin] = useState(24);

  return (
    <PdfShell
      task={task}
      accept={TYPES.join()}
      multiple
      hasFiles={files.length > 0}
      resetKey={`${files.map((f) => f.name + f.size).join("|")}${size}${margin}`}
      onFiles={(next) => task.run(async () => {
        const images = next.filter((f) => TYPES.includes(f.type));
        setFiles((old) => [...old, ...images]);
        if (images.length < next.length) throw new PdfError("errType");
      })}
      settings={
        <>
          <div className="flex flex-wrap gap-2">
            <Option active={size === "a4"} onClick={() => setSize("a4")}>A4</Option>
            <Option active={size === "fit"} onClick={() => setSize("fit")}>{t("fit")}</Option>
          </div>
          <Slider label={t("margin")} value={margin} min={0} max={72} onChange={setMargin} />
        </>
      }
      onRun={async () => {
        const doc = await PDFDocument.create();
        const limit = deviceLimits();
        for (const file of files) {
          const bitmap = await createImageBitmap(file);
          const dim = fitWithin(bitmap.width, bitmap.height, limit.side, limit.area);
          const canvas = createCanvas(dim.width, dim.height);
          context2d(canvas).drawImage(bitmap, 0, 0, dim.width, dim.height);
          bitmap.close();
          const jpeg = file.type === "image/jpeg";
          const bytes = await (await canvasToBlob(canvas, jpeg ? "jpeg" : "png")).arrayBuffer();
          releaseCanvas(canvas);
          const image = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);

          const landscape = dim.width > dim.height;
          const [pw, ph] = size === "fit"
            ? [dim.width * 0.75 + margin * 2, dim.height * 0.75 + margin * 2]
            : landscape ? [A4[1], A4[0]] : A4;
          const k = Math.min((pw - margin * 2) / dim.width, (ph - margin * 2) / dim.height);
          const w = dim.width * k;
          const h = dim.height * k;
          doc.addPage([pw, ph]).drawImage(image, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
        return { blob: await pdfBlob(doc), name: "images.pdf" };
      }}
    >
      <FileList_ files={files} onChange={setFiles} />
    </PdfShell>
  );
}
```[cite: 5]

### `src/components/pdf/PdfWatermark.tsx`
```tsx
import { useState } from "react";
import { degrees } from "pdf-lib";
import { Option, PdfShell, Slider, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { canvasToBlob, pdfBlob } from "@/lib/pdfExport";
import { baseName, context2d, createCanvas, fitWithin, loadPdf, releaseCanvas, visualPage } from "@/components/pdf/utils";

// يُرسم النص على canvas حتى تظهر العربية متصلة دون تضمين خطوط
function textCanvas(text: string, color: string) {
  const font = "bold 160px system-ui, sans-serif";
  const probe = context2d(createCanvas(1, 1));
  probe.font = font;
  const full = Math.ceil(probe.measureText(text).width) + 40;
  const k = Math.min(1, 4000 / full);
  const canvas = createCanvas(Math.ceil(full * k), Math.ceil(240 * k));
  const ctx = context2d(canvas);
  ctx.scale(k, k);
  Object.assign(ctx, { font, fillStyle: color, textAlign: "center", textBaseline: "middle" });
  ctx.direction = /[\u0600-\u06FF]/.test(text) ? "rtl" : "ltr";
  ctx.fillText(text, full / 2, 120);
  return canvas;
}

async function imageCanvas(file: File) {
  const bitmap = await createImageBitmap(file);
  const dim = fitWithin(bitmap.width, bitmap.height, 2000, 4_000_000);
  const canvas = createCanvas(dim.width, dim.height);
  context2d(canvas).drawImage(bitmap, 0, 0, dim.width, dim.height);
  bitmap.close();
  return canvas;
}

export default function PdfWatermark() {
  const t = usePdfText();
  const task = useTask();
  const { file, count, open } = usePdfFile(task);
  const [type, setType] = useState<"text" | "logo">("text");
  const [text, setText] = useState("Platec");
  const [color, setColor] = useState("#737373");
  const [logo, setLogo] = useState<File | null>(null);
  const [opacity, setOpacity] = useState(30);
  const [size, setSize] = useState(60);
  const [diagonal, setDiagonal] = useState(true);

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      canRun={type === "text" ? !!text.trim() : !!logo}
      onFiles={open}
      resetKey={[file?.name, file?.size, type, text, color, logo?.name, logo?.size, opacity, size, diagonal].join()}
      settings={
        <>
          <div className="flex flex-wrap gap-2">
            <Option active={type === "text"} onClick={() => setType("text")}>{t("text")}</Option>
            <Option active={type === "logo"} onClick={() => setType("logo")}>{t("logo")}</Option>
          </div>
          {type === "text" ? (
            <>
              <input dir="auto" aria-label={t("text")} value={text} maxLength={60} onChange={(e) => setText(e.target.value)} className="h-10 rounded-full bg-neutral-100 px-4 text-sm dark:bg-[#2a2a2a]" />
              <label className="flex items-center justify-between text-sm">
                {t("color")}
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </label>
            </>
          ) : (
            <label className="flex flex-col gap-2 text-sm">
              {t("chooseLogo")}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setLogo(e.target.files?.[0] ?? logo)} />
              {logo && <bdi className="text-neutral-500">{logo.name}</bdi>}
            </label>
          )}
          <Slider label={t("opacity")} value={opacity} min={5} max={100} unit="%" onChange={setOpacity} />
          <Slider label={t("size")} value={size} min={10} max={90} unit="%" onChange={setSize} />
          <Option active={diagonal} onClick={() => setDiagonal(!diagonal)}>{t("diagonal")}</Option>
        </>
      }
      onRun={async () => {
        const doc = await loadPdf(file!);
        const canvas = type === "text" ? textCanvas(text.trim(), color) : await imageCanvas(logo!);
        const image = await doc.embedPng(await (await canvasToBlob(canvas, "png")).arrayBuffer());
        const ratio = canvas.height / canvas.width;
        releaseCanvas(canvas);
        const turn = diagonal ? 45 : 0;
        const cos = Math.cos((turn * Math.PI) / 180);
        const sin = Math.sin((turn * Math.PI) / 180);
        doc.getPages().forEach((page) => {
          const view = visualPage(page);
          const width = Math.min((view.width * size) / 100, (view.height * 0.8) / ratio);
          const height = width * ratio;
          const u = view.width / 2 - (width * cos - height * sin) / 2;
          const v = view.height / 2 - (width * sin + height * cos) / 2;
          page.drawImage(image, { ...view.point(u, v), width, height, opacity: opacity / 100, rotate: degrees(view.angle + turn) });
        });
        return { blob: await pdfBlob(doc), name: `${baseName(file!)}-watermarked.pdf` };
      }}
    >
      <p className="text-center text-sm"><bdi>{file?.name}</bdi> (<bdi>{count}</bdi>)</p>
    </PdfShell>
  );
}
```[cite: 6]