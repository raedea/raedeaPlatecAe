export type WallpaperStyle = "solid" | "linear" | "radial";
export type ExportFormat = "svg" | "png" | "webp" | "pdf";
export type ExportScale = 1 | 2;

export interface WallpaperConfig {
  width: number;
  height: number;
  style: WallpaperStyle;
  /** لون أساسي بصيغة #rrggbb */
  color: string;
  /** لون ثانوي للتدرج بصيغة #rrggbb */
  color2: string;
}

export type WallpaperExportErrorCode =
  | "invalid-size"
  | "invalid-color"
  | "canvas-too-large"
  | "canvas-unavailable"
  | "render-failed"
  | "unsupported-format"
  | "unknown";

export class WallpaperExportError extends Error {
  readonly code: WallpaperExportErrorCode;
  constructor(code: WallpaperExportErrorCode) {
    super(code);
    this.name = "WallpaperExportError";
    this.code = code;
  }
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_CANVAS_SIDE = 8192;

function assertConfig(c: WallpaperConfig): void {
  if (
    !Number.isInteger(c.width) ||
    !Number.isInteger(c.height) ||
    c.width <= 0 ||
    c.height <= 0
  ) {
    throw new WallpaperExportError("invalid-size");
  }
  if (!HEX_RE.test(c.color) || !HEX_RE.test(c.color2)) {
    throw new WallpaperExportError("invalid-color");
  }
}

/** تحويل HSV إلى hex (h: 0-360، s و v: 0-1) */
export function hsvToHex(h: number, s: number, v: number): string {
  const sat = Math.min(1, Math.max(0, s));
  const val = Math.min(1, Math.max(0, v));
  const c = val * sat;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = val - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** تحويل hex إلى HSV (h: 0-360، s و v: 0-1) */
export function hexToHsv(
  hex: string,
): { h: number; s: number; v: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

/** يبني SVG كامل للخلفية (مستقل عن React) */
export function buildWallpaperSvg(c: WallpaperConfig): string {
  assertConfig(c);
  const { width: w, height: h, style, color, color2 } = c;

  let defs = "";
  let fill = color;
  if (style === "linear") {
    defs = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color2}"/></linearGradient></defs>`;
    fill = "url(#g)";
  } else if (style === "radial") {
    defs = `<defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.75"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color2}"/></radialGradient></defs>`;
    fill = "url(#g)";
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<rect width="${w}" height="${h}" fill="${fill}"/></svg>`;
}

export function buildFileName(
  c: WallpaperConfig,
  format: ExportFormat,
  scale: ExportScale,
): string {
  const suffix = format !== "svg" && scale === 2 ? "@2x" : "";
  const hex = c.color.slice(1).toLowerCase();
  return `platec-wallpaper-${c.width}x${c.height}-${c.style}-${hex}${suffix}.${format}`;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new WallpaperExportError("render-failed"));
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: "image/png" | "image/webp",
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        // المتصفح القديم قد يرجع PNG بدل WebP، فنتحقق من النوع
        blob && blob.type === mime
          ? resolve(blob)
          : reject(new WallpaperExportError("unsupported-format")),
      mime,
      0.95,
    );
  });
}

/** يرسم SVG على canvas ويعيد Blob بصيغة PNG أو WebP */
export async function renderWallpaperBlob(
  c: WallpaperConfig,
  format: "png" | "webp",
  scale: ExportScale,
): Promise<Blob> {
  assertConfig(c);
  const canvasW = c.width * scale;
  const canvasH = c.height * scale;
  if (canvasW > MAX_CANVAS_SIDE || canvasH > MAX_CANVAS_SIDE) {
    throw new WallpaperExportError("canvas-too-large");
  }

  const svgBlob = new Blob([buildWallpaperSvg(c)], {
    type: "image/svg+xml;charset=utf-8",
  });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await loadImage(svgUrl);
    const canvas = document.createElement("canvas");
    canvas.width = canvasW;
    canvas.height = canvasH;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new WallpaperExportError("canvas-unavailable");

    ctx.drawImage(img, 0, 0, canvasW, canvasH);
    return await canvasToBlob(
      canvas,
      format === "png" ? "image/png" : "image/webp",
    );
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

/** ينشئ ملف PDF بأبعاد الخلفية نفسها دون هوامش (يُحمَّل jsPDF عند الطلب فقط) */
export async function renderWallpaperPdf(
  c: WallpaperConfig,
  scale: ExportScale,
): Promise<Blob> {
  assertConfig(c);
  // نستخدم PNG عالي الدقة داخل PDF للحفاظ على الجودة
  const pngBlob = await renderWallpaperBlob(c, "png", scale);
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new WallpaperExportError("render-failed"));
    reader.readAsDataURL(pngBlob);
  });

  const { jsPDF } = await import("jspdf");
  const orientation = c.width >= c.height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [c.width, c.height],
    hotfixes: ["px_scaling"],
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, c.width, c.height, undefined, "FAST");
  return pdf.output("blob");
}

/** ينزّل Blob ثم ينظّف الرابط المؤقت */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // تأخير بسيط لأن Safari قد يحتاج الرابط بعد click
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** الدالة العامة للتصدير (للاستخدام في المتصفح فقط) */
export async function exportWallpaper(
  c: WallpaperConfig,
  format: ExportFormat,
  scale: ExportScale = 1,
): Promise<void> {
  try {
    let blob: Blob;
    if (format === "svg") {
      blob = new Blob([buildWallpaperSvg(c)], { type: "image/svg+xml" });
    } else if (format === "pdf") {
      blob = await renderWallpaperPdf(c, scale);
    } else {
      blob = await renderWallpaperBlob(c, format, scale);
    }
    downloadBlob(blob, buildFileName(c, format, scale));
  } catch (err) {
    if (err instanceof WallpaperExportError) throw err;
    throw new WallpaperExportError("unknown");
  }
}