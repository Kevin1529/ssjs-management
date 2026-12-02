"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useDonationForm } from "@/hooks/useDonationForm";
import DonationForm from "./DonationForm";

interface Props {
  onClose: () => void;
}

/**
 * Full-screen dialog hosting the donation form. Mount it only while open:
 * unmounting resets the form, so reopening always starts clean.
 */
export default function DonationModal({ onClose }: Props) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const form = useDonationForm();

  // Closing mid-submit would hide the reference number of a donation that is still being saved.
  const busy = form.submitting;
  const busyRef = useRef(busy);
  const closeRef = useRef(onClose);
  useEffect(() => {
    busyRef.current = busy;
    closeRef.current = onClose;
  });

  const requestClose = () => {
    if (!busyRef.current) closeRef.current();
  };

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  // Portalled: the sticky header uses backdrop-filter, which would otherwise
  // become the containing block of this fixed overlay.
  return createPortal(
    <div
      className="fixed inset-0 z-[60] overflow-y-auto bg-black/50 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="mx-auto my-4 w-full max-w-3xl rounded-2xl bg-white shadow-2xl outline-none"
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8">
          <div>
            <h2 id={titleId} className="text-xl font-semibold text-brand">
              Make a donation
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your certificate is emailed after we verify the payment.
            </p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            aria-label="Close donation form"
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </header>

        <DonationForm form={form} onClose={requestClose} />
      </div>
    </div>,
    document.body,
  );
}
