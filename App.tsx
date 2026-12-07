import { lazy, Suspense } from "react";
import { Link, RouterProvider, usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ThemeProvider } from "@/components/ThemeProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CardGrid from "@/components/CardGrid";
import BackArrow from "@/components/icons/BackArrow";
import { categories } from "@/data/tools";

// تحميل أداة الخلفيات عند الطلب فقط
const WallpaperCreator = lazy(
  () => import("@/components/wallpapers/creator/WallpaperCreator")
);

const BACK_BTN =
  "mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800";

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className={BACK_BTN}>
      <BackArrow />
    </Link>
  );
}

function NotFound() {
  const t = useTranslations();
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="mb-4 text-2xl font-bold">404</h1>
      <Link href="/" className="underline">
        {t("home")}
      </Link>
    </section>
  );
}

function RouterView() {
  const path = usePathname();
  const t = useTranslations();

  // الصفحة الرئيسية  →  app/[locale]/(site)/page.tsx
  if (path === "/") {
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

  // كل البطاقات  →  (site)/cards/page.tsx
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

  // تواصل معنا  →  (site)/contact/page.tsx
  if (path === "/contact") {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <BackLink href="/" label={t("back")} />
        <h1 className="text-2xl font-bold md:text-3xl">{t("contact")}</h1>
        <p className="text-gray-600 dark:text-gray-400">
          الصفحة قيد الإنشاء، وسيتم إضافة معلومات التواصل قريباً.
        </p>
      </main>
    );
  }

  // الخصوصية والشروط  →  (site)/privacy & (site)/terms
  if (path === "/privacy" || path === "/terms") {
    const title = t(path === "/privacy" ? "privacy" : "terms");
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <BackLink href="/" label={t("back")} />
        <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      </section>
    );
  }

  // قائمة الأدوات  →  (site)/tools/page.tsx
  if (path === "/tools") {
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

  // /tools/[category]  →  (site)/tools/[category]/page.tsx
  const catMatch = path.match(/^\/tools\/([^/]+)$/);
  if (catMatch) {
    const cat = categories.find((c) => c.slug === catMatch[1]);
    if (!cat) return <NotFound />;
    return (
      <section className="mx-auto max-w-3xl px-4 py-10">
        <BackLink href="/tools" label={t("back")} />
        <h1 className="mb-6 text-2xl font-bold">{t(cat.titleKey)}</h1>
        <CardGrid
          items={cat.tools.map((tool) => ({
            href: `/tools/${cat.slug}/${tool.slug}`,
            title: t(tool.titleKey),
          }))}
        />
      </section>
    );
  }

  // /tools/[category]/[tool]  →  tools/[category]/[tool]/page.tsx (خارج مجموعة الموقع)
  const toolMatch = path.match(/^\/tools\/([^/]+)\/([^/]+)$/);
  if (toolMatch) {
    const cat = categories.find((c) => c.slug === toolMatch[1]);
    const tool = cat?.tools.find((x) => x.slug === toolMatch[2]);
    if (!cat || !tool) return <NotFound />;
    return (
      <section className="mx-auto max-w-5xl px-4 py-10">
        <BackLink href={`/tools/${cat.slug}`} label={t("back")} />
        <h1 className="mb-6 text-2xl font-bold">{t(tool.titleKey)}</h1>
        {tool.slug === "create-wallpaper" && (
          <Suspense fallback={null}>
            <WallpaperCreator />
          </Suspense>
        )}
      </section>
    );
  }

  return <NotFound />;
}

function LayoutShell() {
  const path = usePathname();
  // الفوتر مخفي في صفحات الأدوات تماماً كما في Next (الأداة خارج مجموعة (site))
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
    <RouterProvider>
      <ThemeProvider>
        <LayoutShell />
      </ThemeProvider>
    </RouterProvider>
  );
}