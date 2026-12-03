import AdminContentFrame from "@/components/layout/AdminContentFrame";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminContentFrame>{children}</AdminContentFrame>;
}
