import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import BackArrow from "@/components/icons/BackArrow";

export default function ContactPage() {
  const t = useTranslations();

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <Link
        href="/"
        aria-label={t("back")}
        className="self-start inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-900 transition hover:bg-neutral-100 dark:text-white dark:hover:bg-neutral-800"
      >
        <BackArrow />
      </Link>

      <h1 className="text-2xl font-bold md:text-3xl">{t("contact")}</h1>
      <p className="text-gray-600 dark:text-gray-400">
        الصفحة قيد الإنشاء، وسيتم إضافة معلومات التواصل قريباً.
      </p>
    </main>
  );
}