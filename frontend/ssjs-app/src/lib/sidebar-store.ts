"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Admin sidebar open/closed state, shared by the sidebar and the content
 * frame without a provider. An explicit choice is remembered in localStorage;
 * until then the sidebar is open on desktop and collapsed on tablet widths.
 */
const STORAGE_KEY = "ssjmm-admin-sidebar";
const CHANGE_EVENT = "ssjmm-admin-sidebar-change";
const DESKTOP_QUERY = "(min-width: 1024px)";

type Choice = "open" | "closed";

// Falls back to memory when localStorage is blocked.
let memoryChoice: Choice | null = null;

function readChoice(): Choice | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === "open" || value === "closed") return value;
  } catch {
    // ignore
  }
  return memoryChoice;
}

function writeChoice(choice: Choice) {
  memoryChoice = choice;
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
    media.removeEventListener("change", onChange);
  };
}

function getSnapshot(): boolean {
  const choice = readChoice();
  if (choice) return choice === "closed";
  return !window.matchMedia(DESKTOP_QUERY).matches;
}

/** `collapsed` is true when only the icon rail is shown. */
export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const toggle = useCallback(() => {
    writeChoice(getSnapshot() ? "open" : "closed");
  }, []);

  return { collapsed, toggle };
}
