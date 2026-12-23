import { downloadBlob } from "@/lib/wallpaperExport";
import { FORMAT_INFO, fitWithin, isHeic, type ImageFormat } from "@/components/images/utils";

export { downloadBlob };

export type ImageErrorCode = "unsupported-input" | "heic-failed" | "decode-failed" | "unsupported-format" | "canvas-unavailable" | "invalid-size";

export class ImageError extends Error {
  readonly code: ImageErrorCode;
  constructor(code: ImageErrorCode) {
    super(code);
    this.name = "ImageError";
    this.code = code;
  }
}

export type SourceImage = {
  file: File;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  capped: boolean;
};

export function deviceLimits() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const limited = window.matchMedia("(pointer: coarse)").matches || (memory !== undefined && memory <= 4);
  return limited ? { side: 4096, area: 16_000_000 } : { side: 8192, area: 40_000_000 };
}

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function context2d(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageError("canvas-unavailable");
  return ctx;
}

export function releaseCanvas(canvas?: HTMLCanvasElement | null) {
  if (canvas) canvas.width = canvas.height = 0;
}

async function decode(blob: Blob) {
  if ("createImageBitmap" in window) {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
      return { image: bmp as CanvasImageSource, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
    }
  }
  const url = URL.createObjectURL(blob);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageError("decode-failed");
  }
  return { image: img as CanvasImageSource, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

export async function loadImageFile(file: File): Promise<SourceImage> {
  const heic = isHeic(file);
  if (!heic && !/^image\/(png|jpe?g|webp)$/.test(file.type) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
    throw new ImageError("unsupported-input");
  }
  let blob: Blob = file;
  if (heic) {
    try {
      const { default: heic2any } = await import("heic2any");
      const out = await heic2any({ blob: file, toType: "image/png" });
      blob = Array.isArray(out) ? out[0] : out;
    } catch {
      blob = file;
    }
  }
  let decoded;
  try {
    decoded = await decode(blob);
  } catch (err) {
    throw heic ? new ImageError("heic-failed") : err;
  }
  try {
    const limits = deviceLimits();
    const size = fitWithin(decoded.width, decoded.height, limits.side, limits.area);
    const canvas = createCanvas(size.width, size.height);
    context2d(canvas).drawImage(decoded.image, 0, 0, size.width, size.height);
    return { file, canvas, ...size, capped: size.width < decoded.width };
  } finally {
    decoded.close();
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat, quality = 0.92): Promise<Blob> {
  const { mime } = FORMAT_INFO[format];
  let target = canvas;
  if (format === "jpeg") {
    target = createCanvas(canvas.width, canvas.height);
    const ctx = context2d(target);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(canvas, 0, 0);
  }
  return new Promise((resolve, reject) => {
    target.toBlob(
      (blob) => {
        if (target !== canvas) releaseCanvas(target);
        if (blob && blob.type === mime) resolve(blob);
        else reject(new ImageError("unsupported-format"));
      },
      mime,
      quality,
    );
  });
}

export function supportsWebp() {
  return createCanvas(1, 1).toDataURL("image/webp").startsWith("data:image/webp");
}

export async function resizeCanvas(source: HTMLCanvasElement, width: number, height: number) {
  const target = createCanvas(width, height);
  try {
    const { default: pica } = await import("pica");
    await pica({ features: ["js", "wasm"] }).resize(source, target);
    return { canvas: target, fallback: false };
  } catch {
    const ctx = context2d(target);
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    return { canvas: target, fallback: true };
  }
}

export async function compressCanvas(canvas: HTMLCanvasElement, format: ImageFormat, quality: number, maxSizeMB?: number) {
  const first = await canvasToBlob(canvas, format, quality);
  if (!maxSizeMB || first.size <= maxSizeMB * 1024 * 1024) return { blob: first, fallback: false };
  try {
    const { default: compress } = await import("browser-image-compression");
    const full = await canvasToBlob(canvas, format, 0.95);
    const file = new File([full], `image.${FORMAT_INFO[format].ext}`, { type: full.type });
    const blob = await compress(file, {
      maxSizeMB,
      initialQuality: quality,
      fileType: full.type,
      alwaysKeepResolution: true,
      useWebWorker: false,
    });
    if (blob.type !== full.type) throw new ImageError("unsupported-format");
    return { blob: blob as Blob, fallback: false };
  } catch {
    return { blob: first, fallback: true };
  }
}