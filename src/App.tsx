import { AppSimulationProvider, Link, useSim, useTranslations } from "./shims/next";
import Header from "./components/Header";
import Footer from "./components/Footer";
import CardGrid from "./components/CardGrid";
import { BackArrow } from "./components/icons";
import WallpaperCreator from "./components/WallpaperCreator";
import { categories } from "./data/tools";

function RouterView() {
  const { path } = useSim();
  const t = useTranslations();

  // 1. صفحة أداة معينة: /tools/[category]/[tool]
  const toolMatch = path.match(/^\/tools\/([^/]+)\/([^/]+)$/);
  if (toolMatch) {
    const [, catSlug, toolSlug] = toolMatch;

    // أداة إنشاء الخلفيات: تطابق wallpaper أو background أو أي مسار مشابه
    if (
      toolSlug.includes("wallpaper") ||
      toolSlug.includes("background") ||
      catSlug === "design" ||
      catSlug === "images"
    ) {
      return <WallpaperCreator />;
    }

    const cat = categories.find((c) => c.slug === catSlug);
    const tool = cat?.tools.find((x) => x.slug === toolSlug);
    return (
      <section className="mx-auto w-full max-w-5xl px-4 py-10">
        <Link
          href={`/tools/${catSlug}`}
          className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
        >
          <BackArrow />
        </Link>
        <h1 className="mb-6 text-2xl font-bold">{tool ? t(tool.titleKey) : toolSlug}</h1>
        <div className="rounded-2xl border-2 border-dashed border-neutral-300 p-8 text-center text-neutral-500 dark:border-neutral-700">
          منطقة أداة <strong>{tool ? t(tool.titleKey) : toolSlug}</strong> — جاهزة لإضافة مكون الأداة في الخطوة القادمة!
        </div>
      </section>
    );
  }

  // 2. صفحة فئة معينة: /tools/[category]
  const catMatch = path.match(/^\/tools\/([^/]+)$/);
  if (catMatch) {
    const cat = categories.find((c) => c.slug === catMatch[1]);
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-10">
        <Link
          href="/"
          className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
        >
          <BackArrow />
        </Link>
        <h1 className="mb-6 text-2xl font-bold">{cat ? t(cat.titleKey) : ""}</h1>
        {cat && (
          <CardGrid
            items={cat.tools.map((tool) => ({
              href: `/tools/${cat.slug}/${tool.slug}`,
              title: t(tool.titleKey),
            }))}
          />
        )}
      </section>
    );
  }

  // 3. صفحة كل البطاقات: /cards
  if (path === "/cards") {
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

  // 4. الصفحة الرئيسية الافتراضية: /
  return (
    <section className="mx-auto w-full max-w-7xl p-[var(--space)] pt-[10rem] pb-6 md:pt-[15rem] md:pb-10 lg:pt-[20rem] lg:pb-14 min-[102.5rem]:max-w-[120rem] min-[102.5rem]:px-0 [--space:clamp(1rem,2.5vw,2.5rem)]">
      <CardGrid
        items={categories.map((c) => ({
          href: `/tools/${c.slug}`,
          title: t(c.titleKey),
        }))}
      />
    </section>
  );
}

function LayoutShell() {
  const { path } = useSim();
  // إخفاء الفوتر داخل صفحات الأدوات تماماً مثل هيكلية موقعك الأصلي
  const isToolPage = /^\/tools\/[^/]+\/[^/]+$/.test(path);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] font-sans text-neutral-900 dark:bg-neutral-900 dark:text-white">
      <Header />
      <main className="flex flex-1 flex-col">
        <RouterView />
      </main>
      {!isToolPage && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AppSimulationProvider>
      <LayoutShell />
    </AppSimulationProvider>
  );
}
