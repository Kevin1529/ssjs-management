"use client";

import { useCallback, useState } from "react";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { cn } from "@/lib/cn";
import PhotoViewer from "./PhotoViewer";

interface ProfilePhotoProps {
  src?: string;
  alt: string;
  /** Pixel size of the square avatar. */
  size?: number;
  fallback?: React.ReactNode;
  className?: string;
  /** Click the photo to open it full size. Only applies when there is a photo. */
  zoomable?: boolean;
}

export default function ProfilePhoto({
  src,
  alt,
  size = 96,
  fallback,
  className,
  zoomable = true,
}: ProfilePhotoProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const avatar = (
    <div
      style={{ width: size, height: size }}
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-tint text-brand",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        (fallback ?? <UserRound size={Math.round(size * 0.42)} />)
      )}
    </div>
  );

  if (!src || !zoomable) return avatar;

  return (
    <>
      <button
        type="button"
        className="photo-trigger shrink-0"
        onClick={() => setOpen(true)}
        aria-label={`View ${alt} full size`}
        title="Click to enlarge"
      >
        {avatar}
      </button>
      {open && <PhotoViewer src={src} alt={alt} onClose={close} />}
    </>
  );
}
