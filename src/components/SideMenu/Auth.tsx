import { Link } from "@/i18n/navigation";
import { useTranslations } from "@/i18n/context";

export type SideMenuUser = { name: string; avatar?: string | null };

/* شارة المستخدم: صورة + اسم داخل إطار دائري بالكامل */
export function UserPill({
  user,
  onClose,
  tone,
}: {
  user: SideMenuUser;
  onClose: () => void;
  tone: "onDark" | "onLight";
}) {
  const border =
    tone === "onDark"
      ? "border-white/40 text-white hover:bg-white/10"
      : "border-black/25 text-black hover:bg-black/5 dark:border-white/30 dark:text-white dark:hover:bg-white/10";

  return (
    <Link
      href="/account"
      onClick={onClose}
      className={`flex max-w-full items-center gap-3 rounded-full border py-1 ps-1 pe-4 transition-colors ${border}`}
    >
      {user.avatar ? (
        <img
          src={user.avatar}
          alt=""
          className="size-9 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neutral-500 text-base font-bold text-white"
        >
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span className="truncate text-base font-semibold">{user.name}</span>
    </Link>
  );
}

/* أزرار تسجيل الدخول وإنشاء حساب
   compact: حجم الهيدر على الكمبيوتر (1024px فأكثر)
   - الارتفاع 2.75rem (44px) ثم 3rem (48px) من 1640px
   - العرض الأدنى 7rem (112px) والخط 1rem ثم 1.125rem */
export function AuthButtons({
  onClose,
  row = false,
  compact = false,
}: {
  onClose?: () => void;
  row?: boolean;
  compact?: boolean;
}) {
  const t = useTranslations();

  const size = compact
    ? "h-11 min-w-28 px-5 text-base min-[102.5rem]:h-12 min-[102.5rem]:min-w-32 min-[102.5rem]:px-6 min-[102.5rem]:text-lg"
    : "flex-1 px-4 py-3 text-lg";

  return (
    <div
      className={`flex gap-3 ${row || compact ? "flex-row" : "flex-col"}`}
    >
      <Link
        href="/login"
        onClick={onClose}
        className={`flex items-center justify-center whitespace-nowrap rounded-lg bg-black font-semibold text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-black ${size}`}
      >
        {t("login")}
      </Link>
      <Link
        href="/signup"
        onClick={onClose}
        className={`flex items-center justify-center whitespace-nowrap rounded-lg border-2 border-black font-semibold text-black transition-colors hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10 ${size}`}
      >
        {t("signup")}
      </Link>
    </div>
  );
}