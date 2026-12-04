"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { setActiveRole, type ActiveRole } from "@/lib/active-role";
import { UNAUTHORIZED_EVENT } from "@/lib/api";
import { ADMIN_LOGIN_PATH, USER_LOGIN_PATH } from "@/lib/auth-routes";
import { getErrorMessage, isAuthError } from "@/lib/errors";
import {
  clearSession,
  getSessionSnapshot,
  parseSession,
  sessionStorageKey,
  subscribeToSession,
} from "@/lib/session-store";
import { SESSION_WARNING_SECONDS } from "@/constants/session";
import { useLogout } from "@/hooks/useLogout";
import { sessionService } from "@/services/session.service";

export type SessionPhase = "idle" | "active" | "warning" | "expired";
export type ExpiryReason = "timeout" | "unauthorized" | "signedOut";

/** An expiry we detected; tied to the exact stored session so a new login clears it. */
interface Expired {
  role: ActiveRole;
  snapshot: string | null;
  reason: ExpiryReason;
}

/**
 * Drives the session-timeout modal with no API calls of its own:
 *  - the end time comes from the login / "stay signed in" responses (see lib/session-store.ts),
 *  - the countdown runs locally and warns SESSION_WARNING_SECONDS before the end,
 *  - any 401 from a normal request, or a sign-out in another tab, shows "session expired",
 *  - "Stay signed in" is the only request, and it only happens on click.
 */
export function useSessionTimeout(role: ActiveRole | null) {
  const router = useRouter();
  const [now, setNow] = useState(0);
  const [expired, setExpired] = useState<Expired | null>(null);
  const [extending, setExtending] = useState(false);
  const [extendError, setExtendError] = useState("");

  const snapshot = useSyncExternalStore(
    subscribeToSession,
    () => getSessionSnapshot(role),
    () => null,
  );
  const session = useMemo(() => parseSession(snapshot), [snapshot]);

  const secondsLeft = session ? Math.max(0, Math.ceil((session.expiresAt - now) / 1000)) : 0;
  const timedOut = session !== null && secondsLeft <= 0;
  const expiredNow = expired && expired.role === role && expired.snapshot === snapshot ? expired : null;
  const running = session !== null && !expiredNow && !timedOut;

  // Tick once a second while counting down; re-check at once when a sleeping tab wakes up.
  useEffect(() => {
    if (!session) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    const onVisible = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session]);

  const expire = useCallback(
    (reason: ExpiryReason) => {
      if (role) setExpired({ role, snapshot, reason });
    },
    [role, snapshot],
  );

  // The server rejected a normal request: the session is gone even if our timer says otherwise.
  useEffect(() => {
    if (!running) return;
    const onUnauthorized = () => expire("unauthorized");
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [running, expire]);

  // Another tab logged out (the browser tells us when localStorage changes in a different tab).
  useEffect(() => {
    if (!role || !running) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === sessionStorageKey(role) && event.newValue === null) expire("signedOut");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [role, running, expire]);

  const extend = useCallback(async () => {
    if (!role || extending) return;
    setExtending(true);
    setExtendError("");

    try {
      await sessionService.extend(role); // saves the new end time; everything else follows from it
    } catch (error) {
      const message = getErrorMessage(error, "Unable to extend your session.");
      if (isAuthError(message)) expire("timeout");
      else setExtendError(message);
    } finally {
      setExtending(false);
    }
  }, [role, extending, expire]);

  const { logout, loggingOut, logoutError } = useLogout(role);

  /** After expiry: forget the dead session and go to the right login page. */
  const loginAgain = useCallback(() => {
    if (role) clearSession(role);
    setActiveRole(null);
    setExpired(null);
    router.replace(role === "admin" ? ADMIN_LOGIN_PATH : USER_LOGIN_PATH);
  }, [role, router]);

  const phase: SessionPhase =
    expiredNow || timedOut
      ? "expired"
      : session
        ? secondsLeft <= SESSION_WARNING_SECONDS
          ? "warning"
          : "active"
        : "idle";

  return {
    phase,
    secondsLeft,
    canExtend: session?.canExtend ?? false,
    reason: (expiredNow?.reason ?? (timedOut ? "timeout" : null)) as ExpiryReason | null,
    extending,
    loggingOut,
    error: extendError || logoutError,
    extend,
    logout,
    loginAgain,
  };
}
