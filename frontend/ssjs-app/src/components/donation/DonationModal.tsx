"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useDonationForm } from "@/hooks/useDonationForm";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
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
    const { overflow, paddingRight } = document.body.style;

    // Lock page scroll without the layout jump caused by the vanishing scrollbar.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;

    // preventScroll: a plain focus() makes the browser scroll (smoothly, because of
    // `html { scroll-behavior: smooth }`), which reads as a jerky open.
    panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  // Portalled: the sticky header uses backdrop-filter, which would otherwise
  // become the containing block of this fixed overlay.
  return createPortal(
    <div
      className="donation-overlay fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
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
        // Flex column: header and footer stay put, only the form body scrolls.
        className="donation-panel flex max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl outline-none sm:max-h-[calc(100dvh-3rem)] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-8">
          <div>
            <h2 id={titleId} className="text-xl font-semibold text-brand">
              Make a donation
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Your receipt is emailed after we verify the payment.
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

        <ErrorBoundary name="donation-form" title="The donation form hit a problem">
          <DonationForm form={form} onClose={requestClose} />
        </ErrorBoundary>
      </div>
    </div>,
    document.body,
  );
}
