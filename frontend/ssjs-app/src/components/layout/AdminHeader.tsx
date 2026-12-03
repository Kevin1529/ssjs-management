"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid, X } from "lucide-react";
import BrandLogo from "@/components/ui/BrandLogo";
import { ADMIN_NAV, type AdminPage } from "@/constants/navigation";
import AdminNavLink from "./AdminNavLink";
import LogoutButton from "./LogoutButton";

const MOBILE_LINK = "gap-3 px-4 py-3";

interface AdminHeaderProps {
  activePage: AdminPage;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
}

export default function AdminHeader({
  activePage,
  onLogout,
  loggingOut,
  logoutError,
}: AdminHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Mobile only: on desktop the navigation lives in AdminSidebar.
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-brand text-white shadow-sm md:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4 sm:px-8">
        <Link
          href="/admin/dashboard"
          className="shrink-0"
          aria-label="Admin dashboard"
        >
          <BrandLogo
            tone="onDark"
            subtitle="ADMINISTRATION"
          />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={
              isMenuOpen ? "Close admin mega menu" : "Open admin mega menu"
            }
            aria-expanded={isMenuOpen}
            aria-controls="admin-mobile-mega-menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white transition hover:bg-white/10"
          >
            {isMenuOpen ? <X size={21} /> : <LayoutGrid size={21} />}
          </button>
        </div>
      </div>

      <nav
        id="admin-mobile-mega-menu"
        aria-label="Admin mega menu"
        hidden={!isMenuOpen}
        className="absolute left-0 right-0 top-full border-t border-white/10 bg-brand px-5 py-4 shadow-xl md:hidden"
      >
        <div className="mx-auto grid max-w-7xl gap-2 sm:grid-cols-2 sm:px-3">
          {ADMIN_NAV.map((item) => (
            <AdminNavLink
              key={item.href}
              item={item}
              active={item.key === activePage}
              className={MOBILE_LINK}
              iconSize={18}
              onClick={() => setIsMenuOpen(false)}
            />
          ))}
          <LogoutButton
            variant="adminMobile"
            onLogout={onLogout}
            loggingOut={loggingOut}
            iconSize={18}
          />
        </div>
      </nav>

      {logoutError && (
        <p
          role="alert"
          className="bg-red-50 px-5 py-2 text-right text-sm text-red-700"
        >
          {logoutError}
        </p>
      )}
      <div
        className="rainbow-divider"
        aria-hidden="true"
      />
    </header>
  );
}
