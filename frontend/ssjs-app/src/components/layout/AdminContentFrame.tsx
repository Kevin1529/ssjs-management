"use client";

import { usePathname } from "next/navigation";
import { ADMIN_LOGIN_PATH } from "@/lib/auth-routes";
import { useSidebarCollapsed } from "@/lib/sidebar-store";

/** Leaves room for the fixed sidebar on desktop; the login page has no sidebar. */
export default function AdminContentFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { collapsed } = useSidebarCollapsed();

  if (pathname === ADMIN_LOGIN_PATH) return <>{children}</>;
  return <div className="admin-content" data-collapsed={collapsed}>{children}</div>;
}
