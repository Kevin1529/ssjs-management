/**
 * Single place every error boundary reports to. Swap `reporter` for Sentry,
 * LogRocket, etc. without touching the boundaries themselves.
 */
export interface ErrorReport {
  error: Error & { digest?: string };
  /** Where it was caught, e.g. "app", "admin", "global", or a widget name. */
  source: string;
  componentStack?: string | null;
}

type Reporter = (report: ErrorReport) => void;

let reporter: Reporter = ({ error, source, componentStack }) => {
  console.error(`[error-boundary:${source}]`, error, componentStack ?? "");
};

export function setErrorReporter(next: Reporter) {
  reporter = next;
}

export function reportError(report: ErrorReport) {
  try {
    reporter(report);
  } catch {
    // Reporting must never throw from inside an error boundary.
  }
}

const IS_DEV = process.env.NODE_ENV !== "production";

/** Technical details are shown in development only; production gets a digest. */
export function describeError(error: Error & { digest?: string }) {
  return IS_DEV ? error.message : "";
}
