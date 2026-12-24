import type { PDFDocument } from "pdf-lib";

export type Result = { blob: Blob; name: string };

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const pdfBlob = async (doc: PDFDocument) => new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });

export function canvasToBlob(canvas: HTMLCanvasElement, format: "png" | "jpeg", quality = 0.92) {
  const type = format === "png" ? "image/png" : "image/jpeg";
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas-export"))), type, quality),
  );
}
```[cite: 7]