import type { ComponentProps } from "react";
import {
  Link as RouterLink,
  useLocation,
} from "react-router-dom";
import { defaultLocale, getLocaleFromPath, type Locale } from "./routing";

// يضيف بادئة اللغة إلى المسار، والإنجليزية (الافتراضية) بدون بادئة
export function withLocale(path: string, locale: Locale): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

// اللغة الحالية حسب الرابط
export function useLocale(): Locale {
  return getLocaleFromPath(useLocation().pathname);
}

// يستخدم بدل Link من next-intl: href بدون بادئة، والبادئة تُضاف تلقائياً
type LinkProps = Omit<ComponentProps<typeof RouterLink>, "to"> & {
  href: string;
};

export function Link({ href, ...props }: LinkProps) {
  const locale = useLocale();
  return <RouterLink to={withLocale(href, locale)} {...props} />;
}