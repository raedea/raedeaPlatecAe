import { useEffect } from "react";
import CardGrid from "@/components/CardGrid";
import { categories } from "@/data/tools";
import { useTranslations } from "@/i18n/context";

export default function ToolsPage() {
  const t = useTranslations();

  // بديل metadata من Next.js
  useEffect(() => {
    document.title = "Platec";
  }, []);

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <CardGrid
        items={categories.map((c) => ({
          href: `/tools/${c.slug}`,
          title: t(c.titleKey),
        }))}
      />
    </section>
  );
}