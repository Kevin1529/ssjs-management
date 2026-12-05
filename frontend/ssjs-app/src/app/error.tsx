"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ui/ErrorFallback";
import { reportError } from "@/lib/report-error";

/** Catches errors in any page below the root layout; the site header stays. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError({ error, source: "app" });
  }, [error]);

  return <ErrorFallback error={error} onRetry={reset} homeHref="/" homeLabel="Back to home" />;
}
