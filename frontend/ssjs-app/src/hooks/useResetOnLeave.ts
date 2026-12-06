"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `reset` when the component unmounts OR is hidden by a navigation.
 * Next can keep a page's state alive after you leave it, so relying on
 * unmount alone leaves old input and validation messages when you come back.
 */
export function useResetOnLeave(reset: () => void) {
  const latest = useRef(reset);

  useEffect(() => {
    latest.current = reset;
  });

  useEffect(() => () => latest.current(), []);
}
