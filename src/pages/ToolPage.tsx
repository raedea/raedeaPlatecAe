import { lazy, Suspense } from "react";
import { useParams } from "react-router-dom";
import { useTranslations } from "@/i18n/context";
import WallpaperCreator from "@/components/wallpapers/creator/WallpaperCreator";
import ImageEnhance from "@/components/images/ImageEnhance";
import ImageResize from "@/components/images/ImageResize";
import ImageCompress from "@/components/images/ImageCompress";
import ImageConvert from "@/components/images/ImageConvert";
import { categories } from "@/data/tools";
import NotFoundPage from "./NotFoundPage";

const IMAGE_TOOLS = {
  enhance: ImageEnhance,
  resize: ImageResize,
  compress: ImageCompress,
  convert: ImageConvert,
};

// تحميل كسول حتى لا تُثقل مكتبات PDF بقية الصفحات
const PDF_TOOLS = {
  merge: lazy(() => import("@/components/pdf/PdfMerge")),
  split: lazy(() => import("@/components/pdf/PdfSplit")),
  organize: lazy(() => import("@/components/pdf/PdfOrganize")),
  rotate: lazy(() => import("@/components/pdf/PdfRotate")),
  "images-to-pdf": lazy(() => import("@/components/pdf/ImagesToPdf")),
  "pdf-to-images": lazy(() => import("@/components/pdf/PdfToImages")),
  "page-numbers": lazy(() => import("@/components/pdf/PdfPageNumbers")),
  watermark: lazy(() => import("@/components/pdf/PdfWatermark")),
};

export default function ToolPage() {
  const { category, tool } = useParams<{ category: string; tool: string }>();
  const t = useTranslations();

  const cat = categories.find((c) => c.slug === category);
  const current = cat?.tools.find((x) => x.slug === tool);
  if (!cat || !current) return <NotFoundPage />;

  const ImageTool = cat.slug === "cat-1" ? IMAGE_TOOLS[current.slug as keyof typeof IMAGE_TOOLS] : undefined;
  const PdfTool = cat.slug === "cat-3" ? PDF_TOOLS[current.slug as keyof typeof PDF_TOOLS] : undefined;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t(current.titleKey)}</h1>

      {current.slug === "create-wallpaper" && <WallpaperCreator />}
      {ImageTool && <ImageTool key={current.slug} />}
      {PdfTool && (
        <Suspense fallback={<div className="mx-auto size-8 animate-spin rounded-full border-2 border-current border-t-transparent" />}>
          <PdfTool key={current.slug} />
        </Suspense>
      )}
    </section>
  );
}