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

export default function ToolPage() {
  const { category, tool } = useParams<{ category: string; tool: string }>();
  const t = useTranslations();

  const cat = categories.find((c) => c.slug === category);
  const current = cat?.tools.find((x) => x.slug === tool);
  if (!cat || !current) return <NotFoundPage />;

  const ImageTool = cat.slug === "cat-1" ? IMAGE_TOOLS[current.slug as keyof typeof IMAGE_TOOLS] : undefined;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t(current.titleKey)}</h1>

      {current.slug === "create-wallpaper" && <WallpaperCreator />}
      {ImageTool && <ImageTool key={current.slug} />}
    </section>
  );
}