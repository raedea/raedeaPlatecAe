import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";

// بديل notFound() من Next.js
export default function NotFoundPage() {
  const t = useTranslations();

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <Link href="/" className="underline">
        {t("back")}
      </Link>
    </main>
  );
}