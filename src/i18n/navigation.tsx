import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { getDir, isLocale, routing, type Locale } from "./routing";

type NavOptions = { locale?: Locale };
type Mode = "push" | "replace";
type RouterState = { locale: Locale; pathname: string };
type RouterCtx = RouterState & {
  go: (href: string, mode: Mode, opts?: NavOptions) => void;
};

const RouterContext = createContext<RouterCtx | null>(null);
const COOKIE = "NEXT_LOCALE";

function normalize(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

// "/ar/tools/x" → { locale: "ar", pathname: "/tools/x" }
export function parseLocation(full: string): RouterState {
  const pathOnly = full.split(/[?#]/)[0];
  const parts = pathOnly.split("/");
  if (parts[1] && isLocale(parts[1])) {
    return {
      locale: parts[1],
      pathname: normalize("/" + parts.slice(2).join("/")),
    };
  }
  return { locale: routing.defaultLocale, pathname: normalize(pathOnly) };
}

// "/tools/x" + ar → "/ar/tools/x"
export function buildHref(locale: Locale, pathname: string): string {
  if (locale === routing.defaultLocale) return pathname;
  return pathname === "/" ? `/${locale}` : `/${locale}${pathname}`;
}

function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

// يحدد اللغة الأولية: البادئة في الرابط، ثم الكوكي، ثم لغة المتصفح
function resolveInitial(): RouterState {
  const parsed = parseLocation(window.location.pathname);
  const hasPrefix = isLocale(window.location.pathname.split("/")[1] ?? "");
  if (hasPrefix) return parsed;

  const preferred =
    readCookie(COOKIE) ??
    (navigator.language.toLowerCase().startsWith("ar") ? "ar" : null);

  if (preferred === "ar") {
    const url =
      buildHref("ar", parsed.pathname) +
      window.location.search +
      window.location.hash;
    window.history.replaceState({}, "", url);
    return { locale: "ar", pathname: parsed.pathname };
  }
  return parsed;
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RouterState>(resolveInitial);

  // زر الرجوع/التقدم في المتصفح
  useEffect(() => {
    const onPop = () => setState(parseLocation(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // يطابق <html lang dir> كما يفعل layout.tsx في Next
  useEffect(() => {
    document.documentElement.lang = state.locale;
    document.documentElement.dir = getDir(state.locale);
  }, [state.locale]);

  const go = useCallback((href: string, mode: Mode, opts?: NavOptions) => {
    const current = parseLocation(window.location.pathname).locale;
    const target = opts?.locale ?? current;
    const { pathname } = parseLocation(href);
    const url = buildHref(target, pathname);

    if (mode === "push") window.history.pushState({}, "", url);
    else window.history.replaceState({}, "", url);

    if (opts?.locale) {
      document.cookie = `${COOKIE}=${target}; path=/; SameSite=Lax`;
    }
    setState({ locale: target, pathname });
    if (mode === "push") window.scrollTo(0, 0);
  }, []);

  const value = useMemo(
    () => ({ locale: state.locale, pathname: state.pathname, go }),
    [state, go]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouterCtx(): RouterCtx {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("Router hooks must be used inside RouterProvider");
  return ctx;
}

/* ---------- واجهة مطابقة لـ next-intl/navigation ---------- */

export function useLocaleContext(): Locale {
  return useRouterCtx().locale;
}

// يعيد المسار بدون بادئة اللغة (مثل usePathname في next-intl)
export function usePathname(): string {
  return useRouterCtx().pathname;
}

export function useRouter() {
  const { go } = useRouterCtx();
  return useMemo(
    () => ({
      push: (href: string, opts?: NavOptions) => go(href, "push", opts),
      replace: (href: string, opts?: NavOptions) => go(href, "replace", opts),
      back: () => window.history.back(),
      forward: () => window.history.forward(),
      refresh: () => window.location.reload(),
      prefetch: () => {},
    }),
    [go]
  );
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  locale?: Locale;
};

export function Link({ href, locale, onClick, children, ...rest }: LinkProps) {
  const { locale: current, go } = useRouterCtx();

  // روابط خارجية أو بريد: تبقى كما هي
  if (/^(https?:|mailto:|tel:)/.test(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  const target = locale ?? current;
  const url = buildHref(target, parseLocation(href).pathname);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target
    ) {
      return;
    }
    e.preventDefault();
    go(href, "push", locale ? { locale } : undefined);
  };

  return (
    <a href={url} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}

export function getPathname({ href, locale }: { href: string; locale: Locale }) {
  return buildHref(locale, parseLocation(href).pathname);
}

export function redirect(href: string) {
  window.location.replace(href);
}