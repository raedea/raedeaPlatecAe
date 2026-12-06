export type WallpaperStyle = "solid" | "linear" | "radial";
export type ExportFormat = "svg" | "png" | "webp" | "pdf";
export type ExportScale = 1 | 2;

export interface WallpaperConfig {
  width: number;
  height: number;
  style: WallpaperStyle;
  color: string;
  color2: string;
}

export function hsvToHex(h: number, s: number, v: number): string {
  const sat = Math.min(1, Math.max(0, s));
  const val = Math.min(1, Math.max(0, v));
  const c = val * sat;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = val - c;
  let r = 0, g = 0, b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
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

export function buildWallpaperSvg(c: WallpaperConfig): string {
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
  return `<svg xmlns="http://w3.org" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}<rect width="${w}" height="${h}" fill="${fill}"/></svg>`;
}

export async function exportWallpaper(c: WallpaperConfig, format: ExportFormat, scale: ExportScale = 1): Promise<void> {
  if (format === "pdf") {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({
      orientation: c.width >= c.height ? "landscape" : "portrait",
      unit: "px",
      format: [c.width, c.height],
    });
    pdf.addImage(buildWallpaperSvg(c), "SVG", 0, 0, c.width, c.height);
    pdf.save(`platec-${c.width}x${c.height}.pdf`);
    return;
  }
  let blob: Blob;
  if (format === "svg") {
    blob = new Blob([buildWallpaperSvg(c)], { type: "image/svg+xml" });
  } else if (format === "png" || format === "webp") {
    const svgUrl = URL.createObjectURL(new Blob([buildWallpaperSvg(c)], { type: "image/svg+xml;charset=utf-8" }));
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = c.width * scale;
    canvas.height = c.height * scale;
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(svgUrl);
    blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), format === "png" ? "image/png" : "image/webp", 0.95));
  } else {
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `platec-${c.width}x${c.height}.${format}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
