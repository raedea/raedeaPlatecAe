aimport { useState } from "react";
import { PDFDocument } from "pdf-lib";
import { FileList_, PdfShell, useTask } from "@/components/pdf/PdfShell";
import { pdfBlob } from "@/lib/pdfExport";
import { isPdf, loadPdf } from "@/components/pdf/utils";

export default function PdfMerge() {
  const task = useTask();
  const [files, setFiles] = useState<File[]>([]);

  return (
    <PdfShell
      task={task}
      multiple
      hasFiles={files.length > 0}
      canRun={files.length > 1}
      resetKey={files.map((f) => `${f.name}${f.size}`).join("|")}
      onFiles={(next) => setFiles((old) => [...old, ...next.filter(isPdf)])}
      onRun={async () => {
        const out = await PDFDocument.create();
        for (const file of files) {
          const source = await loadPdf(file);
          (await out.copyPages(source, source.getPageIndices())).forEach((p) => out.addPage(p));
        }
        return { blob: await pdfBlob(out), name: "merged.pdf" };
      }}
    >
      <FileList_ files={files} onChange={setFiles} />
    </PdfShell>
  );
}