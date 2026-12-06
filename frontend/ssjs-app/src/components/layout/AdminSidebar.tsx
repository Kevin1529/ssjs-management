"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { ADMIN_NAV, type AdminPage } from "@/constants/navigation";
import { useSidebarCollapsed } from "@/lib/sidebar-store";
import AdminNavLink from "./AdminNavLink";
import LogoutButton from "./LogoutButton";

interface AdminSidebarProps {
  activePage: AdminPage;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
}

/**
 * Tablet/desktop admin navigation: a fixed left panel that animates between
 * full width and an icon rail. Hidden below `md`, where the header's mobile
 * menu (AdminHeader) is used instead.
 */
export default function AdminSidebar({
  activePage,
  onLogout,
  loggingOut,
  logoutError,
}: AdminSidebarProps) {
  const { collapsed, toggle } = useSidebarCollapsed();
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside
      aria-label="Admin sidebar"
      data-collapsed={collapsed}
      className="admin-sidebar border-r border-white/10 bg-brand text-white"
    >
      <div className="flex items-center gap-2 border-b border-white/10 px-3 py-5" style={{ minHeight: 89 }}>
        <Link
          href="/admin/dashboard"
          aria-label="Admin dashboard"
          className="admin-brand min-w-0 flex-1"
        >
          <BrandLogo tone="onDark" size="md" subtitle="ADMINISTRATION" />
        </Link>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="admin-toggle flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <ToggleIcon size={18} aria-hidden="true" className="shrink-0" />
          <span className="admin-label">{collapsed ? "Expand menu" : "Collapse menu"}</span>
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {ADMIN_NAV.map((item) => (
          <AdminNavLink
            key={item.href}
            item={item}
            active={item.key === activePage}
            collapsed={collapsed}
            className="gap-3 px-4 py-3"
            iconSize={18}
          />
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <LogoutButton
          variant="adminSidebar"
          iconOnly={collapsed}
          onLogout={onLogout}
          loggingOut={loggingOut}
        />
        {logoutError && !collapsed && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {logoutError}
          </p>
        )}
      </div>
    </aside>
  );
}
