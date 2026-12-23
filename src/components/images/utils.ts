export type ImageFormat = "png" | "webp" | "jpeg";

export const FORMAT_INFO: Record<ImageFormat, { label: string; mime: string; ext: string }> = {
  png: { label: "PNG", mime: "image/png", ext: "png" },
  webp: { label: "WebP", mime: "image/webp", ext: "webp" },
  jpeg: { label: "JPEG", mime: "image/jpeg", ext: "jpg" },
};

export const FORMATS = Object.keys(FORMAT_INFO) as ImageFormat[];

export const ACCEPT = "image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif";

export const isHeic = (file: File) => /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function outputName(file: File, suffix: string, format: ImageFormat) {
  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  return `${base}-${suffix}.${FORMAT_INFO[format].ext}`;
}

/** يصغّر الأبعاد مع الحفاظ على النسبة حتى لا تتجاوز السقف */
export function fitWithin(width: number, height: number, side: number, area: number) {
  const k = Math.min(1, side / width, side / height, Math.sqrt(area / (width * height)));
  return { width: Math.max(1, Math.floor(width * k)), height: Math.max(1, Math.floor(height * k)) };
}

export type Adjustments = { brightness: number; contrast: number; saturation: number; sharpness: number };

export const NO_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0, sharpness: 0 };

/** مستويات تلقائية: تمديد المدى بين أغمق وأفتح 0.5% من البكسلات */
export function autoLevels({ data }: ImageData): [number, number] {
  const hist = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    hist[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++;
    total++;
  }
  // صورة شفافة بالكامل: لا يوجد ما يُمدَّد
  if (total === 0) return [0, 255];
  const cut = total * 0.005;
  let low = 0;
  let high = 255;
  for (let sum = hist[0]; low < 255 && sum <= cut; sum += hist[++low]);
  for (let sum = hist[255]; high > 0 && sum <= cut; sum += hist[--high]);
  // نحدّ من قوة التمديد حتى لا تحترق الألوان
  return [Math.min(low, 48), Math.max(high, 207)];
}

/** تعديل البكسلات مباشرة (ctx.filter غير مدعوم في كل المتصفحات) */
export function applyAdjustments(image: ImageData, a: Adjustments, levels?: [number, number]) {
  const { data, width, height } = image;
  const [low, high] = levels ?? [0, 255];
  const span = Math.max(1, high - low);
  const stretch = 255 / span;
  const contrast = 1 + a.contrast / 100;
  const saturation = 1 + a.saturation / 100;
  const offset = a.brightness * 1.28;
  const tone = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) tone[v] = ((v - low) * stretch - 128) * contrast + 128 + offset;

  for (let i = 0; i < data.length; i += 4) {
    const r = tone[data[i]];
    const g = tone[data[i + 1]];
    const b = tone[data[i + 2]];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    data[i] = gray + (r - gray) * saturation;
    data[i + 1] = gray + (g - gray) * saturation;
    data[i + 2] = gray + (b - gray) * saturation;
  }

  if (a.sharpness > 0) sharpen(data, width, height, a.sharpness / 100);
  return image;
}

// نحتفظ بثلاثة أسطر فقط بدل نسخة كاملة من الصورة لتوفير الذاكرة
function sharpen(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const row = width * 4;
  let prev = data.slice(0, row);
  let cur = data.slice(0, row);
  let next = data.slice(0, row);
  for (let y = 0; y < height; y++) {
    if (y + 1 < height) next.set(data.subarray((y + 1) * row, (y + 2) * row));
    else next.set(cur);
    for (let x = 0; x < row; x++) {
      if (x % 4 === 3) continue;
      const left = x >= 4 ? cur[x - 4] : cur[x];
      const right = x + 4 < row ? cur[x + 4] : cur[x];
      data[y * row + x] = cur[x] + amount * (4 * cur[x] - left - right - prev[x] - next[x]);
    }
    [prev, cur, next] = [cur, next, prev];
  }
}