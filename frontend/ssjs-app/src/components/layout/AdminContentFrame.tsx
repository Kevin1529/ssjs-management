"use client";

import { usePathname } from "next/navigation";
import { ADMIN_LOGIN_PATH } from "@/lib/auth-routes";

/** Leaves room for the fixed sidebar on desktop; the login page has no sidebar. */
export default function AdminContentFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === ADMIN_LOGIN_PATH) return <>{children}</>;
  return <div className="admin-content">{children}</div>;
}
