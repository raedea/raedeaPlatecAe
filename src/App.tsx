import { useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, Outlet, useLocation } from "react-router-dom";
import { I18nProvider } from "./i18n/I18nProvider";
import { arMessages } from "./i18n/messages/ar";
import { enMessages } from "./i18n/messages/en";
import { frMessages } from "./i18n/messages/fr";
import { deMessages } from "./i18n/messages/de";
import { esMessages } from "./i18n/messages/es";
import { zhMessages } from "./i18n/messages/zh";
import { jaMessages } from "./i18n/messages/ja";
import { koMessages } from "./i18n/messages/ko";
import { ruMessages } from "./i18n/messages/ru";
import { ptMessages } from "./i18n/messages/pt";
import { itMessages } from "./i18n/messages/it";
import { hiMessages } from "./i18n/messages/hi";
import { trMessages } from "./i18n/messages/tr";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ViewportRuler from "@/components/ViewportRuler";
import HomePage from "./pages/HomePage";
import ToolsIndexPage from "./pages/ToolsIndexPage";
import ToolDetailPage from "./pages/ToolDetailPage";
import WallpaperCreator from "@/components/WallpaperCreator";
import PrivacyPage from "./pages/PrivacyPage";
import TermsPage from "./pages/TermsPage";
import { ThemeProvider } from "@/components/ThemeProvider";

export const SUPPORTED_LOCALES = [
  "en",
  "ar",
  "fr",
  "de",
  "es",
  "zh",
  "ja",
  "ko",
  "ru",
  "pt",
  "it",
  "hi",
  "tr",
] as const;

export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = "ar";

const RTL_LOCALES = new Set<string>(["ar"]);

type LoadedMessages = {
  locale: AppLocale;
  messages: Record<string, unknown>;
};

const MESSAGE_BUNDLES: Record<AppLocale, Record<string, unknown>> = {
  ar: arMessages,
  en: enMessages,
  fr: frMessages,
  de: deMessages,
  es: esMessages,
  zh: zhMessages,
  ja: jaMessages,
  ko: koMessages,
  ru: ruMessages,
  pt: ptMessages,
  it: itMessages,
  hi: hiMessages,
  tr: trMessages,
};

function getMessagesForLocale(locale: AppLocale): LoadedMessages {
  return {
    locale,
    messages: MESSAGE_BUNDLES[locale] ?? MESSAGE_BUNDLES[DEFAULT_LOCALE],
  };
}

function isSupportedLocale(val: string | undefined): val is AppLocale {
  return Boolean(val && (SUPPORTED_LOCALES as readonly string[]).includes(val));
}

function getBrowserPreferredLocale(): AppLocale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages)) candidates.push(...navigator.languages);
  if (navigator.language) candidates.push(navigator.language);
  for (const raw of candidates) {
    const lower = raw.toLowerCase();
    const base = lower.split("-")[0];
    if (isSupportedLocale(lower)) return lower;
    if (isSupportedLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

function getSavedOrPreferredLocale(): AppLocale {
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem("preferred_locale");
      if (isSupportedLocale(saved ?? undefined)) return saved as AppLocale;
    } catch {
      // ignore storage errors
    }
  }
  return getBrowserPreferredLocale();
}

function RootRedirect() {
  const location = useLocation();
  const targetLocale = getSavedOrPreferredLocale();
  const rest = location.pathname === "/" ? "" : location.pathname;
  return <Navigate to={`/${targetLocale}${rest}${location.search}${location.hash}`} replace />;
}

function LocaleRedirect() {
  const location = useLocation();
  const parts = location.pathname.split("/").filter(Boolean);
  const rest = parts.slice(1).join("/");
  const nextPath = `/${DEFAULT_LOCALE}${rest ? `/${rest}` : ""}${location.search}${location.hash}`;
  return <Navigate to={nextPath} replace />;
}

function Shell({ locale }: { locale: AppLocale }) {
  const [loaded, setLoaded] = useState<LoadedMessages>(() => getMessagesForLocale(locale));

  useEffect(() => {
    setLoaded(getMessagesForLocale(locale));
  }, [locale]);

  useEffect(() => {
    const isRtl = RTL_LOCALES.has(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
  }, [locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem("preferred_locale", locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  return (
    <I18nProvider messages={loaded.messages}>
      <ThemeProvider>
        <ViewportRuler>
          <Header />
          <main className="flex flex-1 flex-col">
            <div className="flex-1">
              <Outlet />
            </div>
            <Footer />
          </main>
        </ViewportRuler>
      </ThemeProvider>
    </I18nProvider>
  );
}

function LocaleLayoutWrapper({ children }: { children?: ReactNode }) {
  return <>{children ?? <Outlet />}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        {SUPPORTED_LOCALES.map((loc) => (
          <Route key={loc} path={`/${loc}`} element={<Shell locale={loc} />}>
            <Route index element={<HomePage />} />
            <Route path="tools" element={<ToolsIndexPage />} />
            <Route path="tools/:slug" element={<ToolDetailPage />} />
            <Route path="wallpaper-creator" element={<WallpaperCreator />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="*" element={<LocaleLayoutWrapper />} />
          </Route>
        ))}
        <Route path="*" element={<LocaleRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;