import { useState } from "react";
import JSZip from "jszip";
import { GRID, Option, PdfShell, Thumb, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { baseName, extractPages, loadPdf, parseRanges } from "@/components/pdf/utils";

type Mode = "ranges" | "each" | "extract";

export default function PdfSplit() {
  const t = usePdfText();
  const task = useTask();
  const { file, count, thumbs, open } = usePdfFile(task, true);
  const [mode, setMode] = useState<Mode>("ranges");
  const [range, setRange] = useState("1");

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      onFiles={open}
      resetKey={`${file?.name}${file?.size}${mode}${range}`}
      info={file && <><bdi>{file.name}</bdi>: <bdi>{count}</bdi></>}
      settings={
        <>
          <div className="flex flex-wrap gap-2">
            {(["ranges", "each", "extract"] as const).map((m) => (
              <Option key={m} active={mode === m} onClick={() => setMode(m)}>{t(m)}</Option>
            ))}
          </div>
          {mode !== "each" && (
            <label className="flex flex-col gap-1 text-sm">
              {t("range")}
              <input dir="ltr" value={range} onChange={(e) => setRange(e.target.value)} className="h-10 rounded-full bg-neutral-100 px-4 dark:bg-[#2a2a2a]" />
            </label>
          )}
        </>
      }
      onRun={async () => {
        const source = await loadPdf(file!);
        const name = baseName(file!);
        const groups = mode === "each" ? source.getPageIndices().map((i) => [i]) : parseRanges(range, count);
        if (mode === "extract") return { blob: await extractPages(source, groups.flat()), name: `${name}-extracted.pdf` };
        const zip = new JSZip();
        for (const [i, pages] of groups.entries()) zip.file(`${name}-${i + 1}.pdf`, await extractPages(source, pages));
        return { blob: await zip.generateAsync({ type: "blob" }), name: `${name}-split.zip` };
      }}
    >
      <div className={GRID}>
        {thumbs.map((src, i) => <Thumb key={i} src={src} label={`${t("page")} ${i + 1}`} />)}
      </div>
    </PdfShell>
  );
}
```[cite: 1, 2, 3, 4]