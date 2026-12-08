import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import { SideMenu } from "./SideMenu";
import { AuthButtons } from "./SideMenu/Auth";

export default function Header() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="relative z-50 h-[3.75rem] w-full bg-white shadow-sm md:h-[4.5rem] lg:h-[5rem] dark:border-b dark:border-white/15 dark:bg-neutral-900">
        <div className="relative mx-auto flex h-full w-full max-w-[120rem] items-center">
          <button
            type="button"
            aria-label={t("menu")}
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="absolute start-4 flex size-12 items-center justify-center md:start-10 min-[102.5rem]:start-[clamp(2.5rem,3.33vw,4rem)]"
          >
            <span className="flex flex-col items-center justify-center gap-1.5 md:hidden">
              <span className="h-0.5 w-6 bg-black dark:bg-white" />
              <span className="h-0.5 w-6 bg-black dark:bg-white" />
              <span className="h-0.5 w-6 bg-black dark:bg-white" />
            </span>

            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`hidden size-6 text-black transition-transform duration-300 md:block dark:text-white ${
                open ? "rotate-180" : ""
              }`}
            >
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>

          <Link
            href="/"
            className="mx-auto text-xl font-bold text-black lg:text-2xl dark:text-white"
          >
            {t("siteName")}
          </Link>

          {/* أزرار الدخول وإنشاء الحساب: كمبيوتر فقط (768px فأكثر) */}
          <div className="absolute end-10 hidden md:flex min-[102.5rem]:end-[clamp(2.5rem,3.33vw,4rem)]">
            <AuthButtons compact />
          </div>
        </div>
      </header>

      <SideMenu open={open} onClose={() => setOpen(false)} />
    </>
  );
}