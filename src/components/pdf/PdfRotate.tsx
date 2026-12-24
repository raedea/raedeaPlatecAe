import { useEffect, useState } from "react";
import { degrees } from "pdf-lib";
import { GRID, Option, PdfShell, Thumb, usePdfFile, usePdfText, useTask } from "@/components/pdf/PdfShell";
import { pdfBlob } from "@/lib/pdfExport";
import { baseName, loadPdf } from "@/components/pdf/utils";

export default function PdfRotate() {
  const t = usePdfText();
  const task = useTask();
  const { file, thumbs, open } = usePdfFile(task, true);
  const [angle, setAngle] = useState(90);
  const [all, setAll] = useState(true);
  const [selected, setSelected] = useState<number[]>([]);
  const included = (i: number) => all || selected.includes(i);

  useEffect(() => setSelected([]), [thumbs]);

  return (
    <PdfShell
      task={task}
      hasFiles={!!file}
      canRun={all || selected.length > 0}
      onFiles={open}
      resetKey={`${file?.name}${file?.size}${angle}${all}${selected.join()}`}
      settings={
        <>
          <p className="text-sm font-semibold">{t("angle")}</p>
          <div className="flex flex-wrap gap-2">
            {[90, 180, 270].map((a) => <Option key={a} active={angle === a} onClick={() => setAngle(a)}><bdi>{a}°</bdi></Option>)}
          </div>
          <div className="flex flex-wrap gap-2">
            <Option active={all} onClick={() => setAll(true)}>{t("all")}</Option>
            <Option active={!all} onClick={() => setAll(false)}>{t("selected")}</Option>
          </div>
        </>
      }
      onRun={async () => {
        const doc = await loadPdf(file!);
        doc.getPages().forEach((page, i) => {
          if (included(i)) page.setRotation(degrees((page.getRotation().angle + angle) % 360));
        });
        return { blob: await pdfBlob(doc), name: `${baseName(file!)}-rotated.pdf` };
      }}
    >
      <div className={GRID}>
        {thumbs.map((src, i) => (
          <Thumb
            key={i}
            src={src}
            label={`${t("page")} ${i + 1}`}
            rotate={included(i) ? angle : 0}
            selected={!all && selected.includes(i)}
            onClick={() => {
              setAll(false);
              setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
            }}
          />
        ))}
      </div>
    </PdfShell>
  );
}