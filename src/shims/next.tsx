import { createContext, useContext, useState, type ReactNode } from "react";

// 1. مخزن الترجمة (عربي / إنجليزي)
export type Lang = "ar" | "en";

const MESSAGES: Record<Lang, Record<string, string>> = {
  ar: {
    siteName: "Platec",
    menu: "القائمة",
    close: "إغلاق",
    settings: "الإعدادات",
    language: "اللغة",
    theme: "المظهر",
    auto: "النظام",
    light: "فاتح",
    dark: "داكن",
    cards: "البطاقات",
    legal: "قانوني",
    terms: "شروط الاستخدام",
    privacy: "سياسة الخصوصية",
    rights: "جميع الحقوق محفوظة",
    home: "الرئيسية",
    back: "رجوع",
    backToMenu: "رجوع",
    contact: "تواصل معنا",
    account: "الحساب",
    login: "تسجيل الدخول",
    signup: "إنشاء حساب",
    cat1: "الخلفيات",
    cat2: "بطاقة 2",
    cat2tool1: "أداة 1",
    cat3: "بطاقة 3",
    cat3tool1: "أداة 1",
    cat4: "بطاقة 4",
    cat4tool1: "أداة 1",
    cat5: "بطاقة 5",
    cat5tool1: "أداة 1",
    cat6: "بطاقة 6",
    cat6tool1: "أداة 1",
    cat7: "بطاقة 7",
    cat7tool1: "أداة 1",
    cat8: "بطاقة 8",
    cat8tool1: "أداة 1",
    cat9: "بطاقة 9",
    cat9tool1: "أداة 1",
    cat10: "بطاقة 10",
    cat10tool1: "أداة 1",
    createWallpaper: "إنشاء خلفية",
    "wallpaper.preview": "معاينة",
    "wallpaper.download": "تنزيل",
    "wallpaper.downloadTitle": "خيارات التنزيل",
    "wallpaper.scale": "الدقة",
    "wallpaper.loading": "جارٍ التصدير...",
    "wallpaper.close": "إغلاق",
    "wallpaper.error": "حدث خطأ أثناء التصدير، حاول مرة أخرى",
    "wallpaper.palette": "لوحة الألوان",
    "wallpaper.customColor": "لون مخصص",
    "wallpaper.style": "النمط",
    "wallpaper.solid": "لون واحد",
    "wallpaper.linear": "تدرّج خطي",
    "wallpaper.radial": "تدرّج دائري",
    "wallpaper.size": "المقاس",
    "wallpaper.showAll": "عرض الكل",
    "wallpaper.back": "رجوع",
    "wallpaper.primaryColor": "اللون الأساسي",
    "wallpaper.secondaryColor": "اللون الثانوي",
    "wallpaper.pickerLabel": "اختَر التشبّع والسطوع",
    "wallpaper.hueLabel": "اختَر درجة اللون",
    "wallpaper.eyeDropper": "سحب لون من الشاشة",
    "wallpaper.customSize": "مقاس مخصص",
    "wallpaper.width": "العرض",
    "wallpaper.height": "الارتفاع",
    "wallpaper.sizeRange": "المقاس المسموح من {min} إلى {max} بكسل",
    white: "أبيض",
    black: "أسود",
    gray: "رمادي",
    red: "أحمر",
    orange: "برتقالي",
    yellow: "أصفر",
    green: "أخضر",
    blue: "أزرق",
    purple: "بنفسجي",
    pink: "وردي",
    sky_blue: "أزرق سماوي",
    brown: "بني",
    gold: "ذهبي",
    turquoise: "فيروزي",
    royal_blue: "أزرق ملكي",
    navy: "كحلي",
    pastel_red: "أحمر فاتح",
    coral: "مرجاني",
    crimson: "قرمزي",
    burgundy: "نبيذي",
    mint: "نعناعي",
    emerald: "زمردي",
    olive: "زيتوني",
    forest_green: "أخضر غامق",
  },
  en: {
    siteName: "Platec",
    menu: "Menu",
    close: "Close",
    settings: "Settings",
    language: "Language",
    theme: "Theme",
    auto: "System",
    light: "Light",
    dark: "Dark",
    cards: "Cards",
    legal: "Legal",
    terms: "Terms of Use",
    privacy: "Privacy Policy",
    rights: "All rights reserved",
    home: "Home",
    back: "Back",
    backToMenu: "Back",
    contact: "Contact Us",
    account: "Account",
    login: "Log in",
    signup: "Sign up",
    cat1: "Wallpapers",
    cat2: "Card 2",
    cat2tool1: "Tool 1",
    cat3: "Card 3",
    cat3tool1: "Tool 1",
    cat4: "Card 4",
    cat4tool1: "Tool 1",
    cat5: "Card 5",
    cat5tool1: "Tool 1",
    cat6: "Card 6",
    cat6tool1: "Tool 1",
    cat7: "Card 7",
    cat7tool1: "Tool 1",
    cat8: "Card 8",
    cat8tool1: "Tool 1",
    cat9: "Card 9",
    cat9tool1: "Tool 1",
    cat10: "Card 10",
    cat10tool1: "Tool 1",
    createWallpaper: "Create Wallpaper",
    "wallpaper.preview": "Preview",
    "wallpaper.download": "Download",
    "wallpaper.downloadTitle": "Download options",
    "wallpaper.scale": "Scale",
    "wallpaper.loading": "Exporting...",
    "wallpaper.close": "Close",
    "wallpaper.error": "Export failed, please try again",
    "wallpaper.palette": "Color palette",
    "wallpaper.customColor": "Custom color",
    "wallpaper.style": "Style",
    "wallpaper.solid": "Solid",
    "wallpaper.linear": "Linear gradient",
    "wallpaper.radial": "Radial gradient",
    "wallpaper.size": "Size",
    "wallpaper.showAll": "Show all",
    "wallpaper.back": "Back",
    "wallpaper.primaryColor": "Primary color",
    "wallpaper.secondaryColor": "Secondary color",
    "wallpaper.pickerLabel": "Pick saturation and brightness",
    "wallpaper.hueLabel": "Pick hue",
    "wallpaper.eyeDropper": "Pick color from screen",
    "wallpaper.customSize": "Custom size",
    "wallpaper.width": "Width",
    "wallpaper.height": "Height",
    "wallpaper.sizeRange": "Allowed range is {min} to {max} pixels",
    white: "White",
    black: "Black",
    gray: "Gray",
    red: "Red",
    orange: "Orange",
    yellow: "Yellow",
    green: "Green",
    blue: "Blue",
    purple: "Purple",
    pink: "Pink",
    sky_blue: "Sky Blue",
    brown: "Brown",
    gold: "Gold",
    turquoise: "Turquoise",
    royal_blue: "Royal Blue",
    navy: "Navy",
    pastel_red: "Pastel Red",
    coral: "Coral",
    crimson: "Crimson",
    burgundy: "Burgundy",
    mint: "Mint",
    emerald: "Emerald",
    olive: "Olive",
    forest_green: "Forest Green",
  },
};

export type Theme = "light" | "dark" | "auto";

type AppCtx = {
  path: string;
  navigate: (to: string) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
};

const Ctx = createContext<AppCtx | null>(null);

export function AppSimulationProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState("/");
  const [lang, setLangState] = useState<Lang>("ar");
  const [theme, setThemeState] = useState<Theme>("auto");

  const setLang = (l: Lang) => {
    setLangState(l);
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = l;
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    const isDark =
      t === "dark" ||
      (t === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
  };

  return (
    <Ctx.Provider value={{ path, navigate: setPath, lang, setLang, theme, setTheme }}>
      <div dir={lang === "ar" ? "rtl" : "ltr"}>{children}</div>
    </Ctx.Provider>
  );
}

export function useSim() {
  const c = useContext(Ctx);
  if (!c) throw new Error("Must be inside AppSimulationProvider");
  return c;
}

export function useTranslations(ns?: string) {
  const { lang } = useSim();
  return (
    key: string,
    params?: Record<string, string | number>,
  ): string => {
    const full = ns ? `${ns}.${key}` : key;
    const raw = MESSAGES[lang][full] ?? MESSAGES[lang][key] ?? key;
    if (!params) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
      name in params ? String(params[name]) : `{${name}`,
    );
  };
}

export function useLocale(): Lang {
  return useSim().lang;
}

export function useTheme() {
  const { theme, setTheme } = useSim();
  return { theme, setTheme };
}

export function usePathname() {
  return useSim().path;
}

export function Link({
  href,
  onClick,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { navigate } = useSim();
  return (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault();
        navigate(href);
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </a>
  );
}
