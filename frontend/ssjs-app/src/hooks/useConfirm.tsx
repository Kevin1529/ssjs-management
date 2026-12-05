"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ConfirmDialog, { type ConfirmOptions } from "@/components/ui/ConfirmDialog";

/**
 * Promise-based modal confirm. `const { confirm, dialog } = useConfirm()`,
 * render `{dialog}` once, then `if (await confirm({...})) { ... }`.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );

  const accept = useCallback(() => settle(true), [settle]);
  const dismiss = useCallback(() => settle(false), [settle]);

  // Never leave a caller awaiting forever if the page goes away.
  useEffect(() => () => resolver.current?.(false), []);

  const dialog = options ? (
    <ConfirmDialog {...options} onConfirm={accept} onCancel={dismiss} />
  ) : null;

  return { confirm, dialog };
}
