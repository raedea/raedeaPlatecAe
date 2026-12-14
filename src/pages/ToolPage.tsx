import { useParams } from "react-router-dom";
import { useTranslations } from "@/i18n/context";
import WallpaperCreator from "@/components/wallpapers/creator/WallpaperCreator";
import { categories } from "@/data/tools";
import NotFoundPage from "./NotFoundPage";

export default function ToolPage() {
  const { category, tool } = useParams<{ category: string; tool: string }>();
  const t = useTranslations();

  const cat = categories.find((c) => c.slug === category);
  const current = cat?.tools.find((x) => x.slug === tool);
  if (!cat || !current) return <NotFoundPage />;

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold">{t(current.titleKey)}</h1>

      {current.slug === "create-wallpaper" && <WallpaperCreator />}
    </section>
  );
}