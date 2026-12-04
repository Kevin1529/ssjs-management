import type { ActiveRole } from "@/lib/active-role";

/**
 * Remembers when the current login ends, so the timeout modal needs no API calls of its own.
 * The server sends "expires in N seconds" with the login response and with every extension;
 * we turn that into a time on this device's clock and keep it in localStorage so a reload
 * (and every other tab) sees the same value.
 */
export interface SessionGrant {
  expiresInSeconds: number;
  canExtend: boolean;
}

export interface StoredSession {
  /** Device clock time (ms) when the session ends. */
  expiresAt: number;
  canExtend: boolean;
}

const CHANGE_EVENT = "ssjmm-session-change";
const keyFor = (role: ActiveRole) => `ssjmm-session:${role}`;

// If localStorage is blocked (private mode, policy) the current tab still works from memory.
const memory = new Map<string, string>();

function readRaw(role: ActiveRole): string | null {
  try {
    return window.localStorage.getItem(keyFor(role)) ?? memory.get(keyFor(role)) ?? null;
  } catch {
    return memory.get(keyFor(role)) ?? null;
  }
}

/** Stable string snapshot for useSyncExternalStore (same value => no re-render). */
export function getSessionSnapshot(role: ActiveRole | null): string | null {
  return role && typeof window !== "undefined" ? readRaw(role) : null;
}

export function parseSession(raw: string | null): StoredSession | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      typeof (value as StoredSession).expiresAt === "number" &&
      typeof (value as StoredSession).canExtend === "boolean"
    ) {
      return value as StoredSession;
    }
  } catch {
    // fall through
  }
  return null;
}

export function saveSession(role: ActiveRole, grant: SessionGrant | undefined) {
  if (typeof window === "undefined" || !grant || !(grant.expiresInSeconds > 0)) return;

  const raw = JSON.stringify({
    expiresAt: Date.now() + grant.expiresInSeconds * 1000,
    canExtend: grant.canExtend,
  } satisfies StoredSession);

  memory.set(keyFor(role), raw);
  try {
    window.localStorage.setItem(keyFor(role), raw);
  } catch {
    // memory copy is enough for this tab
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearSession(role: ActiveRole) {
  if (typeof window === "undefined") return;

  memory.delete(keyFor(role));
  try {
    window.localStorage.removeItem(keyFor(role));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Fires for changes in this tab and (via the browser's storage event) in other tabs. */
export function subscribeToSession(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export const sessionStorageKey = keyFor;
