import { Suspense } from "react";
import type { Metadata } from "next";
import GlobalApiLoader from "@/components/layout/GlobalApiLoader";
import SessionTimeout from "@/components/layout/SessionTimeout";
import SiteHeader from "@/components/layout/SiteHeader";
import "./globals.css";
import LoadingScreen from "@/components/ui/LoadingScreen";

export const metadata: Metadata = {
  title: "SSJMM | Member Portal",
  description:
    "Shri Saurashtra Sthanakwasi Jain Mitra Mandal – member services and community portal.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <Suspense fallback={<LoadingScreen />}>
          <SiteHeader />
        </Suspense>
        <GlobalApiLoader />
        <Suspense fallback={<LoadingScreen />}>
          <SessionTimeout />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
