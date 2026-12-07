import {
  wallpaperPalette,
  wallpaperFamilies,
  type PaletteShade,
} from "@/data/wallpaperPalette";
import type { ExportFormat, WallpaperStyle } from "@/lib/wallpaperExport";

export const FORMATS: ExportFormat[] = ["svg", "png", "webp", "pdf"];
export const STYLES: WallpaperStyle[] = ["solid", "linear", "radial"];

export const MIN_DIM = 100;
export const MAX_DIM = 7680;

export const DEFAULT_SHEET_VH = 50;

export type Preset = { key: string; width: number; height: number; label: string };

export const PRESETS: Preset[] = [
  { key: "fhd", width: 1920, height: 1080, label: "1920 × 1080 (Full HD 16:9)" },
  { key: "qhd", width: 2560, height: 1440, label: "2560 × 1440 (2K QHD)" },
  { key: "uhd", width: 3840, height: 2160, label: "3840 × 2160 (4K UHD)" },
  { key: "story", width: 1080, height: 1920, label: "1080 × 1920 (Story / Reels 9:16)" },
  { key: "square", width: 1080, height: 1080, label: "1080 × 1080 (Square 1:1)" },
  { key: "og", width: 1200, height: 630, label: "1200 × 630 (Open Graph)" },
];

export const ALL_SHADES: PaletteShade[] = [
  ...wallpaperPalette,
  ...wallpaperFamilies.flatMap((f) => f.shades),
];

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export function parseDim(raw: string): number | null {
  if (raw.trim() === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

export function isValidDim(n: number | null): n is number {
  return n !== null && n >= MIN_DIM && n <= MAX_DIM;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function findClosestShade(hex: string): PaletteShade | undefined {
  const target = hex.toUpperCase();

  const exact = ALL_SHADES.find((s) => s.hex.toUpperCase() === target);
  if (exact) return exact;

  const [r, g, b] = hexToRgbTuple(target);
  let best: PaletteShade | undefined;
  let bestDist = Infinity;

  for (const shade of ALL_SHADES) {
    const [sr, sg, sb] = hexToRgbTuple(shade.hex);
    const dist = (r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = shade;
    }
  }

  return best;
}