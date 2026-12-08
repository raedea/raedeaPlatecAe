import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import type { Theme } from "@/components/ThemeProvider";
import { useTheme } from "@/components/ThemeProvider";
import XIcon from "@/components/icons/XIcon";
import {
  SettingsRows,
  SettingsPages,
  applyLocale,
  iconBox,
  type Lang,
  type SettingsPage,
} from "./Settings";
import { AuthButtons, UserPill, type SideMenuUser } from "./Auth";

export function SideMenu({
  open,
  onClose,
  user = null,
}: {
  open: boolean;
  onClose: () => void;
  user?: SideMenuUser | null;
}) {
  const t = useTranslations();
  const { pathname } = useLocation();
  const { setTheme } = useTheme();

  const [page, setPage] = useState<SettingsPage | null>(null);

  const closeAll = () => {
    setPage(null);
    onClose();
  };

  const goBack = () => setPage((p) => (p === "theme" ? "settings" : null));

  const setLang = (l: Lang) => {
    applyLocale(l, pathname);
    closeAll();
  };

  const chooseTheme = (value: Theme) => {
    setTheme(value);
    closeAll();
  };

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (page) setPage(page === "theme" ? "settings" : null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, page]);

  useEffect(() => {
    if (open) return;
    const id = setTimeout(() => setPage(null), 300);
    return () => clearTimeout(id);
  }, [open]);

  const hidden = !open;

  const linkLarge =
    "block px-4 py-3 text-lg font-medium hover:underline md:px-6 md:hover:no-underline md:hover:bg-black/5 lg:text-xl dark:md:hover:bg-white/10";

  return (
    <>
      <div
        onClick={closeAll}
        className={`fixed inset-0 z-[55] bg-black/50 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-hidden={hidden}
        inert={hidden}
        className={`fixed inset-y-0 start-0 z-[60] h-dvh w-[75%] overflow-hidden bg-black transition-[transform,opacity] duration-300 sm:w-80 md:pointer-events-none md:inset-0 md:flex md:h-auto md:w-auto md:items-center md:justify-center md:overflow-visible md:bg-transparent ${
          open
            ? "translate-x-0 opacity-100"
            : "ltr:-translate-x-full rtl:translate-x-full md:translate-x-0 md:opacity-0"
        }`}
      >
        <div className="max-md:h-full max-md:overflow-y-auto md:pointer-events-auto md:relative md:flex md:flex-col md:h-auto md:min-h-[22rem] md:max-h-[75dvh] md:w-[50vw] md:min-w-[35rem] md:max-w-[60rem] md:overflow-hidden md:rounded-2xl md:shadow-2xl">
          <div className="relative hidden shrink-0 items-center bg-white text-black md:flex md:h-16 dark:bg-neutral-900 dark:text-white">
            <button
              type="button"
              aria-label={t("close")}
              onClick={closeAll}
              className={`${iconBox} absolute end-4 top-1/2 -translate-y-1/2 cursor-pointer rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10`}
            >
              <XIcon />
            </button>
          </div>

          <section className="relative flex min-h-[6.25rem] flex-col items-center justify-center gap-3 bg-black px-14 py-5 text-white md:hidden">
            <button
              type="button"
              aria-label={t("close")}
              onClick={closeAll}
              className={`${iconBox} absolute end-1 top-1 z-20 cursor-pointer rounded-full text-white transition-colors`}
            >
              <XIcon />
            </button>
            <p className="text-3xl font-bold">{t("siteName")}</p>
            {user && <UserPill user={user} onClose={onClose} tone="onDark" />}
          </section>

          <div className="bg-white text-black dark:bg-neutral-900 dark:text-white md:flex md:flex-1 md:min-h-0 md:pb-4">
            <div className="relative md:flex-1 md:overflow-hidden">
              <div className="md:h-full md:overflow-y-auto">
                <Link href="/" onClick={closeAll} className={linkLarge}>
                  {t("home")}
                </Link>
                <Link href="/cards" onClick={closeAll} className={linkLarge}>
                  {t("cards")}
                </Link>
                <SettingsRows onOpen={setPage} />
              </div>
            </div>

            <div className="relative md:flex-1 md:overflow-hidden md:border-s md:border-black/15 dark:md:border-white/20">
              <div className="md:h-full md:overflow-y-auto">
                {user && (
                  <div className="hidden border-b border-black/15 px-5 py-3 md:flex md:px-6 min-[102.5rem]:px-8 dark:border-white/20">
                    <UserPill user={user} onClose={closeAll} tone="onLight" />
                  </div>
                )}

                {user && (
                  <Link href="/account" onClick={closeAll} className={linkLarge}>
                    {t("account")}
                  </Link>
                )}

                <section aria-label={t("legal")} className="flex flex-col">
                  <Link href="/terms" onClick={closeAll} className={linkLarge}>
                    {t("terms")}
                  </Link>
                  <Link href="/privacy" onClick={closeAll} className={linkLarge}>
                    {t("privacy")}
                  </Link>
                  <Link href="/contact" onClick={closeAll} className={linkLarge}>
                    {t("contact")}
                  </Link>
                </section>
              </div>
            </div>
          </div>

          {!user && (
            <section className="shrink-0 border-t border-black/15 bg-white px-5 py-5 text-black dark:border-white/20 dark:bg-neutral-900 dark:text-white md:hidden">
              <AuthButtons onClose={onClose} />
            </section>
          )}

          <div
            onClick={goBack}
            aria-hidden
            className={`hidden cursor-pointer bg-black/30 transition-opacity duration-200 dark:bg-black/40 md:absolute md:inset-0 md:z-20 md:block md:rounded-2xl ${
              page ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />

          <SettingsPages
            page={page}
            onOpen={setPage}
            onBack={goBack}
            onLang={setLang}
            onTheme={chooseTheme}
            className="hidden md:absolute md:inset-y-0 md:start-0 md:z-30 md:flex md:w-1/2"
          />
        </div>

        <SettingsPages
          page={page}
          onOpen={setPage}
          onBack={goBack}
          onLang={setLang}
          onTheme={chooseTheme}
          className="absolute inset-0 z-10 flex md:hidden"
        />
      </aside>
    </>
  );
}