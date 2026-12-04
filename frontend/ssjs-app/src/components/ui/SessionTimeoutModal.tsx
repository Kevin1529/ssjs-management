"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Clock, LogOut } from "lucide-react";
import Button from "@/components/ui/Button";
import type { ExpiryReason, SessionPhase } from "@/hooks/useSessionTimeout";

interface SessionTimeoutModalProps {
  phase: Extract<SessionPhase, "warning" | "expired">;
  secondsLeft: number;
  canExtend: boolean;
  reason: ExpiryReason | null;
  extending: boolean;
  loggingOut: boolean;
  error: string;
  onExtend: () => void;
  onLogout: () => void;
  onLoginAgain: () => void;
}

/**
 * Inline styles on purpose: this dialog must look right even if the stylesheet is stale or
 * still loading (it is the last thing a person sees before being signed out).
 */
const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 2147483000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    background: "rgba(10, 14, 40, 0.72)",
  },
  dialog: {
    width: "100%",
    maxWidth: 420,
    padding: "28px 24px 24px",
    textAlign: "center",
    background: "#ffffff",
    borderRadius: 20,
    boxShadow: "0 24px 70px rgba(0, 0, 0, 0.45)",
    color: "#1a237e",
  },
  icon: {
    display: "inline-flex",
    height: 56,
    width: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9999,
    background: "#e8ecff",
    color: "#1a237e",
  },
  title: { marginTop: 16, fontSize: "1.25rem", fontWeight: 600, color: "#1a237e" },
  text: { marginTop: 8, fontSize: "0.9rem", lineHeight: 1.5, color: "#555b6e" },
  countdown: {
    marginTop: 16,
    fontSize: "2.25rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
    fontVariantNumeric: "tabular-nums",
    color: "#b3261e",
  },
  error: { marginTop: 12, fontSize: "0.85rem", color: "#b3261e" },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginTop: 22,
  },
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    whiteSpace: "nowrap",
  },
} satisfies Record<string, React.CSSProperties>;

const EXPIRED_TEXT: Record<ExpiryReason, string> = {
  timeout: "For your security you have been signed out because your session ended.",
  unauthorized: "Your session is no longer valid, so you have been signed out.",
  signedOut: "You were signed out in another browser tab.",
};

export function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Blocking dialog for the end of a session. "warning" counts down and lets the person stay
 * signed in; "expired" only offers to log in again. Esc and outside clicks do nothing on purpose.
 */
export default function SessionTimeoutModal({
  phase,
  secondsLeft,
  canExtend,
  reason,
  extending,
  loggingOut,
  error,
  onExtend,
  onLogout,
  onLoginAgain,
}: SessionTimeoutModalProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const expired = phase === "expired";

  // Lock page scroll and keep keyboard focus inside the dialog.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    const dialog = dialogRef.current;
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>("button:not([disabled])")];
      if (focusable.length === 0) return event.preventDefault();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [phase]);

  // Screen readers hear the time left only every 30 seconds (and the last 10), not every tick.
  const announce =
    !expired && (secondsLeft % 30 === 0 || secondsLeft <= 10)
      ? `Your session ends in ${Math.floor(secondsLeft / 60)} minutes ${secondsLeft % 60} seconds.`
      : undefined;

  return createPortal(
    <div style={styles.overlay}>
      <div
        ref={dialogRef}
        style={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        key={phase}
      >
        <div style={styles.icon} aria-hidden="true">
          {expired ? <LogOut size={26} /> : <Clock size={26} />}
        </div>

        <h2 id={titleId} style={styles.title}>
          {expired ? "Session expired" : "Your session is about to expire"}
        </h2>

        <p id={descId} style={styles.text}>
          {expired
            ? EXPIRED_TEXT[reason ?? "timeout"]
            : canExtend
              ? "Do you want to stay signed in? Any unsaved changes will be lost if the session ends."
              : "You have reached the longest time a session can last. Please save your work; you will need to log in again."}
        </p>

        {!expired && (
          <>
            <p style={styles.countdown} aria-hidden="true">
              {formatCountdown(secondsLeft)}
            </p>
            <p style={styles.srOnly} role="status" aria-live="polite">
              {announce}
            </p>
          </>
        )}

        {error && (
          <p style={styles.error} role="alert">
            {error}
          </p>
        )}

        <div style={styles.actions}>
          {expired ? (
            <Button onClick={onLoginAgain} data-autofocus>
              Log in again
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={onLogout}
                loading={loggingOut}
                loadingText="Logging out..."
                disabled={extending}
              >
                Log out
              </Button>
              {canExtend && (
                <Button
                  onClick={onExtend}
                  loading={extending}
                  loadingText="Extending..."
                  disabled={loggingOut}
                  data-autofocus
                >
                  Stay signed in
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
