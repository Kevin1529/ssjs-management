import { Suspense } from "react";
import type { Metadata } from "next";
import GlobalApiLoader from "@/components/layout/GlobalApiLoader";
import SessionTimeout from "@/components/layout/SessionTimeout";
import SiteHeader from "@/components/layout/SiteHeader";
import "./globals.css";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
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
        <ErrorBoundary name="site-header" silent>
          <Suspense fallback={<LoadingScreen />}>
            <SiteHeader />
          </Suspense>
        </ErrorBoundary>
        <GlobalApiLoader />
        <ErrorBoundary name="session-timeout" silent>
          <Suspense fallback={<LoadingScreen />}>
            <SessionTimeout />
          </Suspense>
        </ErrorBoundary>
        {children}
      </body>
    </html>
  );
}
