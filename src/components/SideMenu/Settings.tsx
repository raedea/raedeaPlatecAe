import { useState } from "react";
import { useLocale } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import { CheckIcon, ChevronRightIcon } from "@/components/icons/base";
import BackArrow from "@/components/icons/BackArrow";

export type Lang = "ar" | "en";
export type SettingsPage = "settings" | "language" | "theme";

export const languages: { code: Lang; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
];

export const themes: { value: Theme; key: "auto" | "light" | "dark" }[] = [
  { value: "auto", key: "auto" },
  { value: "light", key: "light" },
  { value: "dark", key: "dark" },
];

// يحفظ اللغة ويعيد التوجيه إلى المسار نفسه باللغة الجديدة
export function applyLocale(locale: Lang, pathname: string) {
  try {
    localStorage.setItem("locale", locale);
  } catch {}

  // نزيل البادئة /ar الحالية ثم نضيفها إذا كانت اللغة الجديدة عربية
  const bare = pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
  const target =
    locale === "ar" ? (bare === "/" ? "/ar" : `/ar${bare}`) : bare;

  window.location.href = target;
}

// حاوية 48px للأزرار المستقلة (إغلاق، رجوع) بسماكة 1.5
export const iconBox =
  "inline-flex size-12 shrink-0 items-center justify-center [&_svg]:size-6 [&_svg]:[stroke-width:1.5]";

// حاوية 24px للأيقونات داخل الصفوف بسماكة 1.5
const inlineIcon =
  "inline-flex size-6 shrink-0 items-center justify-center [&_svg]:size-6 [&_svg]:[stroke-width:1.5]";

// تعويض الفراغ الداخلي للأيقونات داخل الحاوية
const chevronIcon = `${inlineIcon} -me-[7px]`;
const checkIcon = `${inlineIcon} -me-[2px]`;

const mainRow =
  "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-start text-lg font-medium md:px-6 md:hover:bg-black/5 lg:text-xl dark:md:hover:bg-white/10";

const valueText = "text-base font-normal opacity-60 lg:text-lg";

const pageRow =
  "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 text-start text-base font-normal md:px-4 lg:text-lg min-[102.5rem]:px-5";

const hoverBg = "hover:bg-black/5 dark:hover:bg-white/10";

const selectedBg = "bg-black/10 dark:bg-white/15";

const Chevron = () => (
  <span aria-hidden className={chevronIcon}>
    <ChevronRightIcon />
  </span>
);

export function SettingsRows({
  onOpen,
}: {
  onOpen: (page: SettingsPage) => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const currentLang = languages.find((l) => l.code === lang)?.label ?? lang;

  return (
    <>
      <button type="button" onClick={() => onOpen("settings")} className={mainRow}>
        {t("settings")}
        <Chevron />
      </button>

      <button type="button" onClick={() => onOpen("language")} className={mainRow}>
        {t("language")}
        <span className="flex items-center gap-2">
          <span className={valueText}>{currentLang}</span>
          <Chevron />
        </span>
      </button>
    </>
  );
}

export function SettingsPages({
  page,
  onOpen,
  onBack,
  onLang,
  onTheme,
  className = "",
}: {
  page: SettingsPage | null;
  onOpen: (page: SettingsPage) => void;
  onBack: () => void;
  onLang: (l: Lang) => void;
  onTheme: (t: Theme) => void;
  className?: string;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const { theme } = useTheme();

  const [lastPage, setLastPage] = useState<SettingsPage | null>(page);
  if (page && page !== lastPage) setLastPage(page);
  const activePage = page ?? lastPage;

  const title =
    activePage === "settings"
      ? t("settings")
      : activePage === "language"
        ? t("language")
        : t("theme");
  const currentTheme = themes.find((m) => m.value === theme);

  return (
    <div
      aria-hidden={!page}
      inert={!page}
      className={`flex-col bg-white text-black transition-opacity duration-200 dark:bg-neutral-900 dark:text-white ${
        page ? "opacity-100" : "pointer-events-none opacity-0"
      } ${className}`}
    >
      <div className="flex h-16 shrink-0 items-center gap-2 border-b border-black/15 px-4 dark:border-white/20">
        <button
          type="button"
          aria-label={t("backToMenu")}
          onClick={onBack}
          className={`${iconBox} cursor-pointer rounded-full transition-colors hover:bg-black/5 dark:hover:bg-white/10`}
        >
          <BackArrow />
        </button>
        <h2 className="text-base font-normal lg:text-lg">{title}</h2>
      </div>

      <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-2 md:gap-1.5 min-[102.5rem]:px-3">
        {activePage === "settings" && (
          <button
            type="button"
            onClick={() => onOpen("theme")}
            className={`${pageRow} ${hoverBg}`}
          >
            {t("theme")}
            <span className="flex items-center gap-2">
              <span className={valueText}>
                {currentTheme ? t(currentTheme.key) : ""}
              </span>
              <Chevron />
            </span>
          </button>
        )}

        {activePage === "language" &&
          languages.map((l) => {
            const active = lang === l.code;
            return (
              <button
                key={l.code}
                type="button"
                aria-pressed={active}
                onClick={() => onLang(l.code)}
                className={`${pageRow} ${active ? selectedBg : hoverBg}`}
              >
                {l.label}
                <span aria-hidden className={checkIcon}>
                  {active && <CheckIcon />}
                </span>
              </button>
            );
          })}

        {activePage === "theme" &&
          themes.map((m) => {
            const active = theme === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => onTheme(m.value)}
                className={`${pageRow} ${active ? selectedBg : hoverBg}`}
              >
                {t(m.key)}
                <span aria-hidden className={checkIcon}>
                  {active && <CheckIcon />}
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
}