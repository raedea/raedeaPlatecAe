export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// يقرأ اللغة من أول جزء في المسار: /ar/... ← عربي، غير ذلك ← الإنجليزية
export function getLocaleFromPath(pathname: string): Locale {
  const first = pathname.split("/")[1] ?? "";
  return isLocale(first) ? first : defaultLocale;
}

// عند أول زيارة: اللغة المحفوظة، ثم لغة المتصفح
export function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem("locale");
    if (saved && isLocale(saved)) return saved;
  } catch {}
  return navigator.language.toLowerCase().startsWith("ar") ? "ar" : defaultLocale;
}