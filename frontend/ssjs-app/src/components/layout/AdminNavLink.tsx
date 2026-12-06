"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "@/constants/navigation";
import { cn } from "@/lib/cn";

type NavItem = (typeof ADMIN_NAV)[number];

interface AdminNavLinkProps {
  item: NavItem;
  active: boolean;
  /** Padding/gap classes, so the sidebar and the mobile menu can size the same link differently. */
  className: string;
  iconSize: number;
  /** Icon-only rail: labels collapse (still available as a tooltip). */
  collapsed?: boolean;
  onClick?: () => void;
}

/**
 * One admin navigation entry, shared by the desktop sidebar and the mobile menu.
 * Items with `children` (Donation Management) list their sub-pages while active.
 */
export default function AdminNavLink({ item, active, className, iconSize, collapsed = false, onClick }: AdminNavLinkProps) {
  const pathname = usePathname();
  const Icon = item.icon;
  const children = "children" in item ? item.children : undefined;

  // The longest matching child wins, so /admin/donations/<id> highlights "Requests".
  const activeChild = children
    ? [...children]
        .sort((a, b) => b.href.length - a.href.length)
        .find((child) => pathname === child.href || pathname.startsWith(`${child.href}/`))?.href
    : undefined;

  return (
    <div className="col-span-full sm:col-span-1">
      <Link
        href={item.href}
        aria-current={active && !children ? "page" : undefined}
        onClick={onClick}
        title={collapsed ? item.label : undefined}
        className={cn(
          "flex items-center rounded-xl text-sm font-medium transition",
          className,
          active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
        )}
      >
        <Icon size={iconSize} aria-hidden="true" className="shrink-0" />
        <span className="admin-label">{item.label}</span>
      </Link>

      {children && active && (
        <ul
          aria-label={`${item.label} sections`}
          hidden={collapsed}
          className="admin-sidebar-sub ml-6 mt-1 space-y-1 border-l border-white/15 pl-3"
        >
          {children.map((child) => {
            const isCurrent = child.href === (activeChild ?? children[0].href);
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={onClick}
                  className={cn(
                    "block rounded-lg px-3 py-2 text-[13px] transition",
                    isCurrent
                      ? "bg-white/10 font-medium text-white"
                      : "text-white/60 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {child.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
