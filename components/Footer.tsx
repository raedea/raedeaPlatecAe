import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";

export default function Footer() {
  const t = useTranslations();

  return (
    <footer className="min-h-[9.375rem] w-full bg-black py-8 text-white lg:py-10">
      <div className="mx-auto flex h-full w-full max-w-[120rem] flex-col items-center justify-center gap-6 px-8">
        <div className="flex w-full max-w-md justify-between text-base font-normal lg:text-[1.125rem]">
          <div className="flex flex-col gap-3">
            <Link href="/" className="hover:underline">
              {t("home")}
            </Link>
            <Link href="/terms" className="hover:underline">
              {t("terms")}
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/contact" className="hover:underline">
              {t("contact")}
            </Link>
            <Link href="/privacy" className="hover:underline">
              {t("privacy")}
            </Link>
          </div>
        </div>
        <p className="text-center text-[0.875rem] font-normal text-white/70 lg:text-base">
          {t("rights")} {t("siteName")} © {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}