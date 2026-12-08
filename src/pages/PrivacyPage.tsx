import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import BackArrow from "@/components/icons/BackArrow";

export default function PrivacyPage() {
  const t = useTranslations();

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/"
        aria-label={t("back")}
        className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
      >
        <BackArrow />
      </Link>

      <h1 className="mb-4 text-2xl font-bold">{t("privacy")}</h1>
    </section>
  );
}