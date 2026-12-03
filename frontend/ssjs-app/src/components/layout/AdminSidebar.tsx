import Link from "next/link";
import BrandLogo from "@/components/ui/BrandLogo";
import { ADMIN_NAV, type AdminPage } from "@/constants/navigation";
import AdminNavLink from "./AdminNavLink";
import LogoutButton from "./LogoutButton";

interface AdminSidebarProps {
  activePage: AdminPage;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
}

/**
 * Desktop admin navigation: a fixed left panel. It is hidden below `md`, where the
 * header's mobile menu (AdminHeader) is used instead.
 */
export default function AdminSidebar({
  activePage,
  onLogout,
  loggingOut,
  logoutError,
}: AdminSidebarProps) {
  return (
    <aside
      aria-label="Admin sidebar"
      className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/10 bg-brand text-white md:flex"
    >
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/admin/dashboard" aria-label="Admin dashboard" className="block">
          <BrandLogo tone="onDark" subtitle="ADMINISTRATION" />
        </Link>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {ADMIN_NAV.map((item) => (
          <AdminNavLink
            key={item.href}
            item={item}
            active={item.key === activePage}
            className="gap-3 px-4 py-3"
            iconSize={18}
          />
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <LogoutButton
          variant="adminSidebar"
          onLogout={onLogout}
          loggingOut={loggingOut}
        />
        {logoutError && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {logoutError}
          </p>
        )}
      </div>
    </aside>
  );
}
