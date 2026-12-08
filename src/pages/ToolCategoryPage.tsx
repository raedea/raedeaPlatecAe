import { useParams } from "react-router-dom";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import CardGrid from "@/components/CardGrid";
import BackArrow from "@/components/icons/BackArrow";
import { categories } from "@/data/tools";
import NotFoundPage from "./NotFoundPage";

export default function ToolCategoryPage() {
  const { category } = useParams<{ category: string }>();
  const t = useTranslations();
  const current = categories.find((c) => c.slug === category);

  if (!current) return <NotFoundPage />;

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/tools"
        aria-label={t("back")}
        className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
      >
        <BackArrow />
      </Link>

      <h1 className="mb-6 text-2xl font-bold">{t(current.titleKey)}</h1>

      <CardGrid
        items={current.tools.map((tool) => ({
          href: `/tools/${current.slug}/${tool.slug}`,
          title: t(tool.titleKey),
        }))}
      />
    </section>
  );
}