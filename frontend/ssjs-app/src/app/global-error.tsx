"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/**
 * Last resort: runs when the root layout itself fails. It replaces the whole
 * document, so it needs its own <html>/<body> and cannot rely on app CSS.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError({ error, source: "global" });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          background: "#f6f8f7",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          color: "#1f2937",
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: 480,
            textAlign: "center",
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 24,
            padding: 40,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 26, color: "#173f35" }}>Something went wrong</h1>
          <p style={{ margin: "14px 0 0", fontSize: 14, lineHeight: 1.6, color: "#6b7280" }}>
            The application hit an unexpected error. Please try again.
          </p>
          {error.digest && (
            <p style={{ margin: "12px 0 0", fontSize: 12, color: "#9ca3af" }}>
              Reference: {error.digest}
            </p>
          )}
          <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                padding: "10px 20px",
                borderRadius: 10,
                border: 0,
                background: "#173f35",
                color: "#fff",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            {/* A full navigation, because the router may be what failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                padding: "10px 20px",
                borderRadius: 10,
                border: "1px solid #d1d5db",
                color: "#173f35",
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Go home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
