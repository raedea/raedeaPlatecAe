import { useState } from "react";
import { StandardFonts, degrees, rgb } from "pdf-lib";
import { Option, PdfShell, Slider, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { pdfBlob } from "@/lib/pdfExport";
import { baseName, loadPdf, visualPage } from "@/components/pdf/utils";

type X = "left" | "center" | "right";
type Y = "top" | "bottom";

export default function PdfPageNumbers() {
  const t = usePdfText();
  const task = useTask();
  const { file, count, open } = usePdfFile(task);
  const [x, setX] = useState<X>("center");
  const [y, setY] = useState<Y>("bottom");
  const [start, setStart] = useState(1);
  const [from, setFrom] = useState(1);
  const [size, setSize] = useState(12);

  const numberInput = (label: string, value: number, min: number, onChange: (n: number) => void) => (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <input type="number" dir="ltr" min={min} value={value} onChange={(e) => onChange(Math.max(min, Math.floor(Number(e.target.value) || min)))} className="h-10 rounded-full bg-neutral-100 px-4 dark:bg-[#2a2a2a]" />
    </label>
  );

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      canRun={from <= count}
      onFiles={open}
      resetKey={`${file?.name}${file?.size}${x}${y}${start}${from}${size}`}
      settings={
        <>
          <p className="text-sm font-semibold">{t("position")}</p>
          <div className="flex flex-wrap gap-2">
            {(["top", "bottom"] as const).map((v) => <Option key={v} active={y === v} onClick={() => setY(v)}>{t(v)}</Option>)}
          </div>
          <div dir="ltr" className="flex flex-wrap gap-2">
            {(["left", "center", "right"] as const).map((v) => <Option key={v} active={x === v} onClick={() => setX(v)}>{t(v)}</Option>)}
          </div>
          {numberInput(t("start"), start, 0, setStart)}
          {numberInput(t("from"), from, 1, setFrom)}
          <Slider label={t("size")} value={size} min={8} max={36} onChange={setSize} />
        </>
      }
      onRun={async () => {
        const doc = await loadPdf(file!);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        doc.getPages().slice(from - 1).forEach((page, i) => {
          const view = visualPage(page);
          const text = String(start + i);
          const width = font.widthOfTextAtSize(text, size);
          const u = x === "left" ? 28 : x === "right" ? view.width - 28 - width : (view.width - width) / 2;
          const v = y === "bottom" ? 24 : view.height - 24 - size;
          page.drawText(text, { ...view.point(u, v), size, font, color: rgb(0, 0, 0), rotate: degrees(view.angle) });
        });
        return { blob: await pdfBlob(doc), name: `${baseName(file!)}-numbered.pdf` };
      }}
    >
      <p className="text-center text-sm"><bdi>{file?.name}</bdi> (<bdi>{count}</bdi>)</p>
    </PdfShell>
  );
}