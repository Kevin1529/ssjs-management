"use client";

import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface PhotoViewerProps {
  src: string;
  alt: string;
  onClose: () => void;
}

/** Full-size photo in a modal. Closes on Esc, the X button, or a click outside the photo. */
export default function PhotoViewer({ src, alt, onClose }: PhotoViewerProps) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="photo-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <span id={titleId} className="sr-only">
        {alt}
      </span>
      <div className="photo-frame" onClick={(event) => event.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element -- user upload from the API, size unknown */}
        <img src={src} alt={alt} />
        <button type="button" className="photo-close" onClick={onClose} aria-label="Close photo" autoFocus>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>,
    document.body,
  );
}
