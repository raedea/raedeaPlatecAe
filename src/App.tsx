import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ViewportRuler from "./components/ViewportRuler";
import { ThemeProvider } from "@/components/ThemeProvider";
import { I18nProvider } from "@/i18n/context";
import { loadMessages, type Messages } from "@/i18n/request";
import { detectLocale, getLocaleFromPath, type Locale } from "@/i18n/routing";
import HomePage from "@/pages/HomePage";
import CardsPage from "@/pages/CardsPage";
import ToolsPage from "@/pages/ToolsPage";
import ToolCategoryPage from "@/pages/ToolCategoryPage";
import ToolPage from "@/pages/ToolPage";
import ContactPage from "@/pages/ContactPage";
import PrivacyPage from "@/pages/PrivacyPage";
import TermsPage from "@/pages/TermsPage";
import NotFoundPage from "@/pages/NotFoundPage";

// الغلاف المشترك: يحمّل الترجمات ويعرض الهيدر والفوتر لكل الصفحات
function Shell() {
  const { pathname } = useLocation();
  const locale: Locale = getLocaleFromPath(pathname);
  const [loaded, setLoaded] = useState<{ locale: Locale; messages: Messages } | null>(null);

  useEffect(() => {
    let active = true;
    loadMessages(locale)
      .catch((err) => {
        console.error("[i18n] فشل تحميل الترجمات", err);
        return {} as Messages;
      })
      .then((messages) => {
        if (active) setLoaded({ locale, messages });
      });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  // لا نعرض شيئاً حتى تُحمَّل ترجمات اللغة الحالية
  if (!loaded || loaded.locale !== locale) {
    return (
      <ViewportRuler>
        <div className="flex-1" />
      </ViewportRuler>
    );
  }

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

// الجذر: إذا كانت لغة الجهاز عربية نحوّل إلى /ar
function RootRoute() {
  if (detectLocale() === "ar") return <Navigate to="/ar" replace />;
  return <HomePage />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          {/* الإنجليزية (بدون بادئة) */}
          <Route path="/" element={<RootRoute />} />
          <Route path="/cards" element={<CardsPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/tools/:category" element={<ToolCategoryPage />} />
          <Route path="/tools/:category/:tool" element={<ToolPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          {/* العربية (بادئة /ar) */}
          <Route path="/ar" element={<HomePage />} />
          <Route path="/ar/cards" element={<CardsPage />} />
          <Route path="/ar/tools" element={<ToolsPage />} />
          <Route path="/ar/tools/:category" element={<ToolCategoryPage />} />
          <Route path="/ar/tools/:category/:tool" element={<ToolPage />} />
          <Route path="/ar/contact" element={<ContactPage />} />
          <Route path="/ar/privacy" element={<PrivacyPage />} />
          <Route path="/ar/terms" element={<TermsPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;