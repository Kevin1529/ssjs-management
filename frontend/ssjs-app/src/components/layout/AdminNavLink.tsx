import Link from "next/link";
import { ADMIN_NAV } from "@/constants/navigation";
import { cn } from "@/lib/cn";

interface AdminNavLinkProps {
  item: (typeof ADMIN_NAV)[number];
  active: boolean;
  /** Padding/gap classes, so the sidebar and the mobile menu can size the same link differently. */
  className: string;
  iconSize: number;
  onClick?: () => void;
}

/** One admin navigation entry, shared by the desktop sidebar and the mobile menu. */
export default function AdminNavLink({ item, active, className, iconSize, onClick }: AdminNavLinkProps) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "flex items-center rounded-xl text-sm font-medium transition",
        className,
        active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon size={iconSize} aria-hidden="true" />
      {item.label}
    </Link>
  );
}
