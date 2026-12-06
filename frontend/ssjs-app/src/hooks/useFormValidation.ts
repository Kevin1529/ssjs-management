"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FieldErrors } from "@/lib/validators";

/**
 * Per-field validation with "show errors when it helps" behaviour: a field's
 * error appears after it is blurred, or for every field once the form has
 * been submitted. `validate` must be a stable reference (module function or
 * useCallback).
 */
export function useFormValidation<V, K extends string = string>(
  values: V,
  validate: (values: V) => FieldErrors<K>,
) {
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);

  const errors = useMemo(() => validate(values), [validate, values]);

  /** The error for a field, or undefined while it should stay quiet. */
  const errorFor = useCallback(
    (field: K): string | undefined =>
      submitted || touched.has(field) ? errors[field] : undefined,
    [errors, submitted, touched],
  );

  const touch = useCallback((field: K) => {
    setTouched((current) => (current.has(field) ? current : new Set(current).add(field)));
  }, []);

  /** Props for any field component that accepts `error` and `onBlur`. */
  const field = useCallback(
    (name: K) => ({ error: errorFor(name), onBlur: () => touch(name) }),
    [errorFor, touch],
  );

  /**
   * Marks the form as submitted. Returns true when valid; otherwise reveals
   * every error and moves focus to the first invalid field inside `form`.
   */
  const check = useCallback(
    (form?: HTMLFormElement | null): boolean => {
      setSubmitted(true);
      if (Object.keys(errors).length === 0) return true;

      requestAnimationFrame(() => {
        form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return false;
    },
    [errors],
  );

  const reset = useCallback(() => {
    setTouched(new Set());
    setSubmitted(false);
  }, []);

  // Leaving the page (even if Next keeps it alive) clears stale messages.
  useEffect(
    () => () => {
      setTouched(new Set());
      setSubmitted(false);
    },
    [],
  );

  return {
    errors,
    isValid: Object.keys(errors).length === 0,
    submitted,
    errorFor,
    field,
    touch,
    check,
    reset,
  };
}
