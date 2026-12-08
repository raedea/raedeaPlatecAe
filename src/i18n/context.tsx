aimport { createContext, useContext, type ReactNode } from "react";
import { translate, type Messages } from "./request";

type Translator = (key: string) => string;

interface I18nValue {
  messages: Messages;
  t: Translator;
}

const I18nContext = createContext<I18nValue | null>(null);

// يغلف التطبيق بعد تحميل الترجمات، ويوفر الدالة t لكل المكونات
export function I18nProvider({
  messages,
  children,
}: {
  messages: Messages;
  children: ReactNode;
}) {
  const value: I18nValue = {
    messages,
    t: (key) => translate(messages, key),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// بديل useTranslations من next-intl
export function useTranslations(): Translator {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useTranslations يجب أن يستخدم داخل I18nProvider");
  return ctx.t;
}