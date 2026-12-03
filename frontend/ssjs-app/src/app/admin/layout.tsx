import { Suspense } from "react";
import AdminContentFrame from "@/components/layout/AdminContentFrame";
import LoadingScreen from "@/components/ui/LoadingScreen";

export default function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AdminContentFrame>{children}</AdminContentFrame>
    </Suspense>
  );
}
