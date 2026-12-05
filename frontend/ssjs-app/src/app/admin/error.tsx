"use client";

import { useEffect } from "react";
import ErrorFallback from "@/components/ui/ErrorFallback";
import { reportError } from "@/lib/report-error";

/** Catches errors in admin pages; the admin sidebar and header stay usable. */
export default function AdminRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError({ error, source: "admin" });
  }, [error]);

  return (
    <ErrorFallback
      error={error}
      onRetry={reset}
      homeHref="/admin/dashboard"
      homeLabel="Back to dashboard"
    />
  );
}
