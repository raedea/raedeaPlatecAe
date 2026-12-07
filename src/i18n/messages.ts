import { routing } from "./routing";

type Messages = Record<string, unknown>;

// تحميل كل ملفات JSON داخل messages/ (بما فيها الفروع مثل wallpapers/creator.json)
const modules = import.meta.glob<Messages>("../messages/**/*.json", {
  eager: true,
  import: "default",
});

// messages/ar/cards.json  →  ["..", "messages", "ar", "cards.json"]  → index 2 = "ar"
const store: Record<string, Messages> = {};
for (const [file, data] of Object.entries(modules)) {
  const locale = file.split("/")[2];
  store[locale] = { ...store[locale], ...data };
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