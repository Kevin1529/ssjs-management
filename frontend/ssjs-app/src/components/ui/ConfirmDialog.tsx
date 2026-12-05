"use client";

import { useEffect, useId, useRef } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button";

export interface ConfirmOptions {
  title: string;
  /** Plain text; line breaks are kept. */
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" for destructive actions, "success" for an acknowledgement. */
  tone?: "default" | "danger" | "success";
  /** Single-button acknowledgement (no Cancel). */
  hideCancel?: boolean;
}

interface ConfirmDialogProps extends ConfirmOptions {
  onConfirm: () => void;
  onCancel: () => void;
}

/** In-app replacement for window.confirm / alert. */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  hideCancel = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const Icon = tone === "success" ? CheckCircle2 : TriangleAlert;
  const iconColor = tone === "danger" ? "#dc2626" : tone === "success" ? "#16a34a" : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role={hideCancel ? "dialog" : "alertdialog"}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <Icon
            size={22}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-brand"
            style={iconColor ? { color: iconColor } : undefined}
          />
          <div className="min-w-0">
            <h3 id={titleId} className="text-lg font-semibold text-brand">
              {title}
            </h3>
            <p id={descId} className="mt-2 whitespace-pre-line text-sm text-gray-500">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          {!hideCancel && (
            <Button variant="secondary" onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
          <Button
            ref={confirmRef}
            variant={tone === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
