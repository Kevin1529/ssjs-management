"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportError } from "@/lib/report-error";
import ErrorFallback from "./ErrorFallback";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Name used in error reports, e.g. "donation-form". */
  name?: string;
  /** Render nothing when it fails (for non-essential chrome); still reported. */
  silent?: boolean;
  /** Custom fallback; receives the error and a reset function. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
  /** Heading for the default compact fallback. */
  title?: string;
  /** Called after the user presses "Try again". */
  onReset?: () => void;
  /** Changing any of these values clears the error automatically. */
  resetKeys?: ReadonlyArray<unknown>;
}

interface ErrorBoundaryState {
  error: Error | null;
}

const keysChanged = (a: ReadonlyArray<unknown> = [], b: ReadonlyArray<unknown> = []) =>
  a.length !== b.length || a.some((item, index) => !Object.is(item, b[index]));

/**
 * Catches render errors in its subtree so one broken widget does not blank
 * the whole page. (Event-handler and async errors are not caught by React
 * boundaries; those are handled where they happen.)
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError({
      error,
      source: this.props.name ?? "widget",
      componentStack: info.componentStack,
    });
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.error && keysChanged(previous.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  reset = () => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.silent) return null;
    if (this.props.fallback) return this.props.fallback(error, this.reset);

    return (
      <ErrorFallback
        compact
        error={error}
        onRetry={this.reset}
        title={this.props.title ?? "This section could not be displayed"}
        message="Something went wrong while showing this section. Please try again."
      />
    );
  }
}
