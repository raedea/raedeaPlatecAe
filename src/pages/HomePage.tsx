import CardGrid from "@/components/CardGrid";
import { categories } from "@/data/tools";
import { useTranslations } from "@/i18n/context";

export default function HomePage() {
  const t = useTranslations();

  return (
    <section className="mx-auto w-full max-w-7xl p-(--space) pt-[10rem] pb-6 md:pt-[15rem] md:pb-10 lg:pt-[20rem] lg:pb-14 min-[102.5rem]:max-w-[120rem] min-[102.5rem]:px-0 [--space:clamp(1rem,2.5vw,2.5rem)]">
      <CardGrid
        items={categories.map((c) => ({
          href: `/tools/${c.slug}`,
          title: t(c.titleKey),
        }))}
      />
    </section>
  );
}