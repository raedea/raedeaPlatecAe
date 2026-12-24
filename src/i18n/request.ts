import { defaultLocale, type Locale } from "./routing";

export type Messages = Record<string, unknown>;

// قائمة ملفات الترجمة داخل كل لغة (مطابقة لمجلد public/messages)
const NAMESPACE_FILES = [
  "common.json",
  "cards.json",
  "images.json",
  "pdf.json",
  "wallpapers/colors.json",
  "wallpapers/creator.json",
];

const cache = new Map<Locale, Promise<Messages>>();

async function loadLocaleFiles(locale: Locale): Promise<Messages> {
  const parts = await Promise.all(
    NAMESPACE_FILES.map(async (file) => {
      try {
        const res = await fetch(`/messages/${locale}/${file}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as Messages;
      } catch (err) {
        console.error(`[i18n] تعذّر تحميل ${locale}/${file}`, err);
        return {};
      }
    }),
  );
  return Object.assign({}, ...parts);
}

// يحمّل لغة معينة، ويضع الإنجليزية كاحتياط للمفاتيح الناقصة
export function loadMessages(locale: Locale): Promise<Messages> {
  let promise = cache.get(locale);
  if (!promise) {
    const fallback =
      locale === defaultLocale
        ? Promise.resolve<Messages>({})
        : loadLocaleFiles(defaultLocale);

    promise = Promise.all([loadLocaleFiles(locale), fallback]).then(
      ([own, base]) => ({ ...base, ...own }),
    );
    cache.set(locale, promise);
  }
  return promise;
}

// يقرأ مفتاحاً متداخلاً مثل "metadata.title"، ويعيد المفتاح نفسه إن لم يوجد
export function translate(messages: Messages, key: string): string {
  const value = key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[part];
    return undefined;
  }, messages);
  if (typeof value !== "string") {
    console.warn(`[i18n] مفتاح ترجمة مفقود: ${key}`);
    return key;
  }
  return value;
}