import { Link } from "@tanstack/react-router";
import type { MenuItem } from "@/components/bepb/menu";

export function MenuLeaf({
  item,
  className,
  activeClassName,
  externalClassName,
  dot,
}: {
  item: MenuItem;
  className: string;
  activeClassName?: string;
  externalClassName?: string;
  dot?: boolean;
}) {
  const bullet = dot ? <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-sidebar-primary" /> : null;
  if (item.href) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className={externalClassName ?? className}
      >
        {bullet}
        {item.label}
        <span aria-hidden className="ml-1 text-[0.7em] opacity-70">
          ↗
        </span>
      </a>
    );
  }
  return (
    <Link to={item.to ?? "/painel"} className={className} activeProps={{ className: activeClassName ?? className }}>
      {bullet}
      {item.label}
    </Link>
  );
}
