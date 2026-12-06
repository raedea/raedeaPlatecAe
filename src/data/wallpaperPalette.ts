export type PaletteShade = { key: string; hex: string };
export type PaletteFamily = { key: string; shades: PaletteShade[] };

export const wallpaperPalette: PaletteShade[] = [
  { key: "white", hex: "#FFFFFF" },
  { key: "black", hex: "#000000" },
  { key: "gray", hex: "#808080" },
  { key: "red", hex: "#FF0000" },
  { key: "orange", hex: "#FFA500" },
  { key: "yellow", hex: "#FFFF00" },
  { key: "green", hex: "#008000" },
  { key: "blue", hex: "#0000FF" },
  { key: "purple", hex: "#800080" },
  { key: "pink", hex: "#F472B6" },
  { key: "sky_blue", hex: "#87CEEB" },
  { key: "brown", hex: "#A52A2A" },
  { key: "gold", hex: "#FFD700" },
  { key: "turquoise", hex: "#40E0D0" },
];

export const wallpaperFamilies: PaletteFamily[] = [
  {
    key: "blue",
    shades: [
      { key: "sky_blue", hex: "#87CEEB" },
      { key: "turquoise", hex: "#40E0D0" },
      { key: "royal_blue", hex: "#4169E1" },
      { key: "navy", hex: "#000080" },
    ],
  },
  {
    key: "red",
    shades: [
      { key: "pastel_red", hex: "#FF6961" },
      { key: "coral", hex: "#FF7F50" },
      { key: "crimson", hex: "#DC143C" },
      { key: "burgundy", hex: "#800020" },
    ],
  },
  {
    key: "green",
    shades: [
      { key: "mint", hex: "#98FF98" },
      { key: "emerald", hex: "#50C878" },
      { key: "olive", hex: "#808000" },
      { key: "forest_green", hex: "#228B22" },
    ],
  },
];
