export type Tool = { slug: string; titleKey: string };
export type Category = { slug: string; titleKey: string; tools: Tool[] };

export const categories: Category[] = [
  {
    slug: "cat-1",
    titleKey: "cat1",
    tools: [
      { slug: "enhance", titleKey: "imageEnhance" },
      { slug: "resize", titleKey: "imageResize" },
      { slug: "compress", titleKey: "imageCompress" },
      { slug: "convert", titleKey: "imageConvert" },
    ],
  },
  { slug: "cat-2", titleKey: "cat2", tools: [{ slug: "create-wallpaper", titleKey: "createWallpaper" }] },
  {
    slug: "cat-3",
    titleKey: "cat3",
    tools: [
      { slug: "merge", titleKey: "pdfMerge" },
      { slug: "split", titleKey: "pdfSplit" },
      { slug: "organize", titleKey: "pdfOrganize" },
      { slug: "rotate", titleKey: "pdfRotate" },
      { slug: "images-to-pdf", titleKey: "imagesToPdf" },
      { slug: "pdf-to-images", titleKey: "pdfToImages" },
      { slug: "page-numbers", titleKey: "pdfPageNumbers" },
      { slug: "watermark", titleKey: "pdfWatermark" },
    ],
  },
  { slug: "cat-4", titleKey: "cat4", tools: [{ slug: "tool-1", titleKey: "cat4tool1" }] },
  { slug: "cat-5", titleKey: "cat5", tools: [{ slug: "tool-1", titleKey: "cat5tool1" }] },
  { slug: "cat-6", titleKey: "cat6", tools: [{ slug: "tool-1", titleKey: "cat6tool1" }] },
  { slug: "cat-7", titleKey: "cat7", tools: [{ slug: "tool-1", titleKey: "cat7tool1" }] },
  { slug: "cat-8", titleKey: "cat8", tools: [{ slug: "tool-1", titleKey: "cat8tool1" }] },
  { slug: "cat-9", titleKey: "cat9", tools: [{ slug: "tool-1", titleKey: "cat9tool1" }] },
  { slug: "cat-10", titleKey: "cat10", tools: [{ slug: "tool-1", titleKey: "cat10tool1" }] },
];