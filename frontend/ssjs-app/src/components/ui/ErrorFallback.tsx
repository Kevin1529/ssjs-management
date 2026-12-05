"use client";

import { Home, RotateCcw, TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import ButtonLink from "@/components/ui/ButtonLink";
import Eyebrow from "@/components/ui/Eyebrow";
import { describeError } from "@/lib/report-error";

interface ErrorFallbackProps {
  error: Error & { digest?: string };
  onRetry: () => void;
  title?: string;
  message?: string;
  /** Where "Go home" leads; omit to hide the button. */
  homeHref?: string;
  homeLabel?: string;
  /** Smaller card for widget-level boundaries. */
  compact?: boolean;
}

/** Friendly full-page or inline fallback shown by every error boundary. */
export default function ErrorFallback({
  error,
  onRetry,
  title = "Something went wrong",
  message = "An unexpected error occurred. You can try again, or return to the home page.",
  homeHref,
  homeLabel = "Go home",
  compact = false,
}: ErrorFallbackProps) {
  const details = describeError(error);

  const card = (
    <section
      role="alert"
      className={
        compact
          ? "w-full rounded-2xl border border-line bg-white p-6 text-center"
          : "w-full max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-[0_15px_60px_rgba(23,63,53,0.07)] sm:p-12"
      }
    >
      <div
        className={
          compact
            ? "mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand"
            : "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-tint text-brand"
        }
      >
        <TriangleAlert size={compact ? 22 : 30} aria-hidden="true" />
      </div>
      {!compact && <Eyebrow className="mt-6 tracking-[0.2em]">UNEXPECTED ERROR</Eyebrow>}
      <h1
        className={
          compact
            ? "mt-3 text-lg font-semibold text-brand"
            : "mt-3 text-3xl font-semibold text-brand"
        }
      >
        {title}
      </h1>
      <p className="mt-3 text-sm leading-6 text-gray-500">{message}</p>

      {details && (
        <pre className="mt-4 max-h-40 overflow-auto rounded-xl bg-gray-50 p-3 text-left text-xs text-red-600">
          {details}
        </pre>
      )}
      {error.digest && (
        <p className="mt-3 text-xs text-gray-400">Reference: {error.digest}</p>
      )}

      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Button onClick={onRetry} icon={<RotateCcw size={16} aria-hidden="true" />}>
          Try again
        </Button>
        {homeHref && (
          <ButtonLink href={homeHref} variant="secondary">
            <Home size={16} aria-hidden="true" />
            {homeLabel}
          </ButtonLink>
        )}
      </div>
    </section>
  );

  if (compact) return card;

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-canvas px-5 py-16">
      {card}
    </main>
  );
}
