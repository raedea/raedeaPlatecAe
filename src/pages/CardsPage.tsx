import CardGrid from "@/components/CardGrid";
import { categories } from "@/data/tools";
import { useTranslations } from "@/i18n/context";

export default function CardsPage() {
  const t = useTranslations();

  return (
    <main className="w-full py-10">
      {categories.map((category) => (
        <section key={category.slug} className="mb-12">
          <h2 className="mx-auto mb-6 max-w-[120rem] px-4 text-2xl font-bold min-[102.5rem]:px-[clamp(2.5rem,3.33vw,4rem)]">
            {t(category.titleKey)}
          </h2>

          <CardGrid
            items={category.tools.map((tool) => ({
              href: `/tools/${category.slug}/${tool.slug}`,
              title: t(tool.titleKey),
            }))}
          />
        </section>
      ))}
    </main>
  );
}