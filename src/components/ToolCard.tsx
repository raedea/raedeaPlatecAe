import { Link } from "@/i18n/navigation";

export default function ToolCard({ href, title }: { href: string; title: string }) {
  return (
    <Link
      href={href}
      className="flex aspect-[10.5/9.375] w-full items-center justify-center rounded-xl border border-black/15 bg-white p-4 text-center text-lg font-semibold text-black shadow-sm transition hover:shadow-md md:aspect-[3/2] md:text-2xl lg:aspect-[6/5] lg:text-3xl dark:border-white/20 dark:bg-neutral-800 dark:text-white"
    >
      {title}
    </Link>
  );
}