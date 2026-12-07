import { routing } from "./routing";

type Messages = Record<string, unknown>;

const modules = import.meta.glob<Messages>("../messages/**/*.json", {
  eager: true,
  import: "default",
});

const store: Record<string, Messages> = {};

for (const [file, data] of Object.entries(modules)) {
  const locale = file.split("/")[2];
  store[locale] ??= {};

  for (const [key, value] of Object.entries(data)) {
    if (key in store[locale]) {
      console.error(
        `[i18n] تعارض في المفتاح "${key}" داخل ${locale} بسبب الملف ${file}`,
      );
      continue;
    }
    store[locale][key] = value;
  }
}

export function getMessages(locale: string): Messages {
  return store[locale] ?? {};
}

export function getValue(obj: Messages, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") return (acc as Messages)[part];
    return undefined;
  }, obj);
}

export const fallbackMessages = getMessages(routing.defaultLocale);