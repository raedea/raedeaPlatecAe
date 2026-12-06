import { useEffect, useState } from "react";
import {
  Link,
  useLocale,
  useSim,
  useTheme,
  useTranslations,
  type Lang,
  type Theme,
} from "../shims/next";
import { BackArrow, CheckIcon, ChevronRightIcon, XIcon } from "./icons";

type SettingsPage = "settings" | "language" | "theme";

const languages: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
];

const themes: { value: Theme; key: "auto" | "light" | "dark" }[] = [
  { value: "auto", key: "auto" },
  { value: "light", key: "light" },
  { value: "dark", key: "dark" },
];

export const iconBox =
  "inline-flex size-12 shrink-0 items-center justify-center [&_svg]:size-6 [&_svg]:[stroke-width:1.5]";
const inlineIcon =
  "inline-flex size-6 shrink-0 items-center justify-center [&_svg]:size-6 [&_svg]:[stroke-width:1.5]";
const chevronIcon = `${inlineIcon} -me-[7px]`;
const checkIcon = `${inlineIcon} -me-[2px]`;
const mainRow =
  "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-start text-lg font-medium md:px-6 md:hover:bg-black/5 lg:text-xl dark:md:hover:bg-white/10";
const valueText = "text-base font-normal opacity-60 lg:text-lg";
const pageRow =
  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 text-start text-base font-normal md:px-4 lg:text-lg min-[102.5rem]:px-5";

export function AuthButtons({
  onClose,
  compact = false,
}: {
  onClose?: () => void;
  compact?: boolean;
}) {
  const t = useTranslations();
  const size = compact
    ? "h-11 min-w-28 px-5 text-base min-[102.5rem]:h-12 min-[102.5rem]:min-w-32 min-[102.5rem]:px-6 min-[102.5rem]:text-lg"
    : "flex-1 px-4 py-3 text-lg";

  return (
    <div className={`flex gap-3 ${compact ? "flex-row" : "flex-col"}`}>
      <Link
        href="/login"
        onClick={onClose}
        className={`flex items-center justify-center whitespace-nowrap rounded-lg bg-black font-semibold text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-black ${size}`}
      >
        {t("login")}
      </Link>
      <Link
        href="/signup"
        onClick={onClose}
        className={`flex items-center justify-center whitespace-nowrap rounded-lg border-2 border-black font-semibold text-black transition-colors hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10 ${size}`}
      >
        {t("signup")}
      </Link>
    </div>
  );
}

export function SideMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations();
  const lang = useLocale();
  const { setLang } = useSim();
  const { theme, setTheme } = useTheme();
  const [page, setPage] = useState<SettingsPage | null>(null);

  const closeAll = () => {
    setPage(null);
    onClose();
  };
  const goBack = () => setPage((p) => (p === "theme" ? "settings" : null));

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
    if (!open) {
      const id = setTimeout(() => setPage(null), 300);
      return () => clearTimeout(id);
    }
  }, [open]);

  const currentLang = languages.find((l) => l.code === lang)?.label ?? lang;
  const currentTheme = themes.find((m) => m.value === theme);
  const linkLarge =
    "block px-4 py-3 text-lg font-medium hover:underline md:px-6 md:hover:no-underline md:hover:bg-black/5 lg:text-xl dark:md:hover:bg-white/10";

  const renderSettingsPanel = (extraClass: string) => (
    <div
      className={`flex-col bg-white text-black transition-opacity duration-200 dark:bg-neutral-900 dark:text-white ${
        page ? "opacity-100" : "pointer-events-none opacity-0"
      } ${extraClass}`}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-black/15 px-4 dark:border-white/20">
        <button
          type="button"
          onClick={goBack}
          className={`${iconBox} cursor-pointer rounded-full hover:bg-black/5 dark:hover:bg-white/10`}
        >
          <BackArrow />
        </button>
        <h2 className="text-base font-normal lg:text-lg">
          {page === "settings" ? t("settings") : page === "language" ? t("language") : t("theme")}
        </h2>
      </div>
      <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-2">
        {page === "settings" && (
          <button
            type="button"
            onClick={() => setPage("theme")}
            className={`${pageRow} hover:bg-black/5 dark:hover:bg-white/10`}
          >
            {t("theme")}
            <span className="flex items-center gap-2">
              <span className={valueText}>{currentTheme ? t(currentTheme.key) : ""}</span>
              <span className={chevronIcon}><ChevronRightIcon /></span>
            </span>
          </button>
        )}
        {page === "language" &&
          languages.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => { setLang(l.code); closeAll(); }}
              className={`${pageRow} ${lang === l.code ? "bg-black/10 dark:bg-white/15" : "hover:bg-black/5 dark:hover:bg-white/10"}`}
            >
              {l.label}
              <span className={checkIcon}>{lang === l.code && <CheckIcon />}</span>
            </button>
          ))}
        {page === "theme" &&
          themes.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => { setTheme(m.value); closeAll(); }}
              className={`${pageRow} ${theme === m.value ? "bg-black/10 dark:bg-white/15" : "hover:bg-black/5 dark:hover:bg-white/10"}`}
            >
              {t(m.key)}
              <span className={checkIcon}>{theme === m.value && <CheckIcon />}</span>
            </button>
          ))}
      </div>
    </div>
  );

  return (
    <>
      <div
        onClick={closeAll}
        className={`fixed inset-0 z-[55] bg-black/50 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed inset-y-0 start-0 z-[60] h-dvh w-[75%] overflow-hidden bg-black transition-[transform,opacity] duration-300 sm:w-80 md:pointer-events-none md:inset-0 md:flex md:h-auto md:w-auto md:items-center md:justify-center md:overflow-visible md:bg-transparent ${
          open
            ? "translate-x-0 opacity-100"
            : "ltr:-translate-x-full rtl:translate-x-full md:translate-x-0 md:opacity-0"
        }`}
      >
        <div className="max-md:h-full max-md:overflow-y-auto md:pointer-events-auto md:relative md:flex md:min-h-[22rem] md:max-h-[75dvh] md:w-[50vw] md:min-w-[35rem] md:max-w-[60rem] md:flex-col md:overflow-hidden md:rounded-2xl md:shadow-2xl">
          <div className="relative hidden shrink-0 items-center bg-white text-black md:flex md:h-16 dark:bg-neutral-900 dark:text-white">
            <button
              type="button"
              onClick={closeAll}
              className={`${iconBox} absolute end-4 top-1/2 -translate-y-1/2 cursor-pointer rounded-full hover:bg-black/5 dark:hover:bg-white/10`}
            >
              <XIcon />
            </button>
          </div>

          <section className="relative flex min-h-[6.25rem] flex-col items-center justify-center gap-3 bg-black px-14 py-5 text-white md:hidden">
            <button type="button" onClick={closeAll} className={`${iconBox} absolute end-1 top-1 z-20 text-white`}>
              <XIcon />
            </button>
            <p className="text-3xl font-bold">{t("siteName")}</p>
          </section>

          <div className="bg-white text-black dark:bg-neutral-900 dark:text-white md:flex md:min-h-0 md:flex-1 md:pb-4">
            <div className="md:flex-1">
              <Link href="/" onClick={closeAll} className={linkLarge}>{t("home")}</Link>
              <Link href="/cards" onClick={closeAll} className={linkLarge}>{t("cards")}</Link>
              <button type="button" onClick={() => setPage("settings")} className={mainRow}>
                {t("settings")}
                <span className={chevronIcon}><ChevronRightIcon /></span>
              </button>
              <button type="button" onClick={() => setPage("language")} className={mainRow}>
                {t("language")}
                <span className="flex items-center gap-2">
                  <span className={valueText}>{currentLang}</span>
                  <span className={chevronIcon}><ChevronRightIcon /></span>
                </span>
              </button>
            </div>

            <div className="md:flex-1 md:border-s md:border-black/15 dark:md:border-white/20">
              <Link href="/terms" onClick={closeAll} className={linkLarge}>{t("terms")}</Link>
              <Link href="/privacy" onClick={closeAll} className={linkLarge}>{t("privacy")}</Link>
              <Link href="/contact" onClick={closeAll} className={linkLarge}>{t("contact")}</Link>
            </div>
          </div>

          <section className="shrink-0 border-t border-black/15 bg-white px-5 py-5 dark:border-white/20 dark:bg-neutral-900 md:hidden">
            <AuthButtons onClose={closeAll} />
          </section>

          {renderSettingsPanel("hidden md:absolute md:inset-y-0 md:start-0 md:z-30 md:flex md:w-1/2")}
        </div>
        {renderSettingsPanel("absolute inset-0 z-10 flex md:hidden")}
      </aside>
    </>
  );
}
