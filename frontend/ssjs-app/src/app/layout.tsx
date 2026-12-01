import type { Metadata } from "next";
import GlobalApiLoader from "@/components/layout/GlobalApiLoader";
import SiteHeader from "@/components/layout/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "SSJMM | Member Portal",
  description: "Shri Saurashtra Sthanakwasi Jain Mitra Mandal – member services and community portal.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <SiteHeader />
        <GlobalApiLoader />
        {children}
      </body>
    </html>
  );
}
