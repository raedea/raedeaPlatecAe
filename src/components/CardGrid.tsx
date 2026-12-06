import ToolCard from "./ToolCard";

export default function CardGrid({
  items,
}: {
  items: { href: string; title: string }[];
}) {
  return (
    <div className="mx-auto grid max-w-[120rem] grid-cols-2 gap-4 px-4 md:grid-cols-3 lg:grid-cols-4 min-[102.5rem]:grid-cols-5 min-[102.5rem]:gap-[1.375rem] min-[102.5rem]:px-[clamp(2.5rem,3.33vw,4rem)]">
      {items.map((item) => (
        <ToolCard key={item.href} href={item.href} title={item.title} />
      ))}
    </div>
  );
}
