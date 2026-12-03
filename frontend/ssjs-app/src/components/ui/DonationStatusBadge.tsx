import { DONATION_STATUS_BADGE_CLASS, DONATION_STATUS_LABEL } from "@/constants/donation";
import { cn } from "@/lib/cn";
import type { DonationStatus } from "@/types/donation";

export default function DonationStatusBadge({ status }: { status: DonationStatus }) {
  return (
    <span
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium",
        DONATION_STATUS_BADGE_CLASS[status] ?? "bg-gray-100 text-gray-700",
      )}
    >
      {DONATION_STATUS_LABEL[status] ?? status}
    </span>
  );
}
