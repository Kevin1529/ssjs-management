import Image from "next/image";
import logo from "@/assets/ssjmm-logo.png";
import { SITE } from "@/constants/site";
import { cn } from "@/lib/cn";

interface BrandLogoProps {
  tone?: "onLight" | "onDark";
  size?: "sm" | "md";
  subtitle?: string;
}

export default function BrandLogo({
  tone = "onLight",
  size = "sm",
  subtitle = SITE.tagline,
}: BrandLogoProps) {
  const dark = tone === "onDark";
  const large = size === "md";

  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFFAE8] ring-2 ring-[#E5B72D]/80",
          large ? "h-14 w-14" : "h-11 w-11",
        )}
      >
        <Image
          src={logo}
          alt="Shri Saurashtra Sthanakwasi Jain Mitra Mandal logo"
          fill
          sizes={large ? "56px" : "44px"}
          className="object-contain"
          priority
        />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block leading-tight font-bold",
            large ? "text-base sm:text-lg" : "text-sm sm:text-base",
            dark ? "text-white" : "text-brand",
          )}
        >
          {SITE.name}
        </span>
        <span
          className={cn(
            "block max-w-[220px] text-[9px] font-semibold leading-snug tracking-[0.08em] sm:text-[10px]",
            dark ? "text-white/75" : "text-ink/65",
          )}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );
}
