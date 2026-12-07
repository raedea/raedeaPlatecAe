import { useCallback } from "react";
import { fallbackMessages, getMessages, getValue } from "./messages";
import { routing } from "./routing";
import { useLocaleContext } from "./navigation";

type Values = Record<string, string | number>;

// مطابق لـ useLocale في next-intl
export function useLocale() {
  return useLocaleContext();
}

// مطابق لـ useTranslations في next-intl، مع الرجوع للإنجليزية عند نقص الترجمة
export function useTranslations(namespace?: string) {
  const locale = useLocaleContext();

  return useCallback(
    (key: string, values?: Values): string => {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      const primary = getValue(getMessages(locale), fullKey);
      const fallback = getValue(fallbackMessages, fullKey);
      const raw =
        typeof primary === "string"
          ? primary
          : typeof fallback === "string"
            ? fallback
            : null;

      if (raw === null) {
        console.error(`[i18n] مفتاح ترجمة مفقود: ${fullKey}`);
        return fullKey;
      }
      if (!values) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k: string) =>
        String(values[k] ?? `{${k}}`)
      );
    },
    [locale, namespace]
  );
}

export { routing };