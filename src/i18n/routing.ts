// نفس إعدادات Next (localePrefix: "as-needed"): الإنجليزية بلا بادئة، والعربية بـ /ar
export const routing = {
  locales: ["en", "ar"] as const,
  defaultLocale: "en" as const,
  localePrefix: "as-needed" as const,
  localeCookie: true,
};

export type Locale = (typeof routing.locales)[number];

export function isLocale(value: string): value is Locale {
  return (routing.locales as readonly string[]).includes(value);
}

export function getDir(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}