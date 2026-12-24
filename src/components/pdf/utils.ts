import * as pdfjs from "pdfjs-dist";
import { PDFDocument, type PDFPage } from "pdf-lib";
import { pdfBlob } from "@/lib/pdfExport";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export class PdfError extends Error {
  key: string;
  constructor(key: string) {
    super(key);
    this.key = key;
  }
}

export const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
export const baseName = (f: File) => f.name.replace(/\.[^.]+$/, "") || "file";
export const loadPdf = async (f: File) => PDFDocument.load(await f.arrayBuffer());

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export async function extractPages(source: PDFDocument, indices: number[]) {
  const out = await PDFDocument.create();
  (await out.copyPages(source, indices)).forEach((p) => out.addPage(p));
  return pdfBlob(out);
}

export function moveItem<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

// يقبل الأرقام العربية والفاصلة العربية
export function parseRanges(input: string, count: number) {
  const clean = input.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/،/g, ",");
  return clean.split(",").map((part) => {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    const a = Number(match?.[1]);
    const b = Number(match?.[2] ?? match?.[1]);
    if (!match || a < 1 || b < a || b > count) throw new PdfError("errRange");
    return Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i);
  });
}

/** يحوّل إحداثيات الصفحة كما يراها المستخدم (مع تدويرها) إلى إحداثيات PDF */
export function visualPage(page: PDFPage) {
  const box = page.getCropBox();
  const angle = ((page.getRotation().angle % 360) + 360) % 360;
  const side = angle === 90 || angle === 270;
  return {
    angle,
    width: side ? box.height : box.width,
    height: side ? box.width : box.height,
    point(u: number, v: number) {
      const [x, y] =
        angle === 90 ? [box.width - v, u]
        : angle === 180 ? [box.width - u, box.height - v]
        : angle === 270 ? [v, box.height - u]
        : [u, v];
      return { x: box.x + x, y: box.y + y };
    },
  };
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function releaseCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0;
  canvas.height = 0;
}

export function context2d(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas-unavailable");
  return ctx;
}

export function deviceLimits() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const limited = window.matchMedia("(pointer: coarse)").matches || (memory !== undefined && memory <= 4);
  return limited ? { side: 4096, area: 16_000_000 } : { side: 8192, area: 40_000_000 };
}

export function fitWithin(width: number, height: number, side: number, area: number) {
  const k = Math.min(1, side / width, side / height, Math.sqrt(area / (width * height)));
  return { width: Math.max(1, Math.floor(width * k)), height: Math.max(1, Math.floor(height * k)) };
}

export const openPdfJs = async (file: File) => pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;

export async function renderThumbs(doc: Awaited<ReturnType<typeof openPdfJs>>, width = 180) {
  const images: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvas, viewport }).promise;
    images.push(canvas.toDataURL("image/jpeg", 0.8));
    releaseCanvas(canvas);
  }
  return images;
}