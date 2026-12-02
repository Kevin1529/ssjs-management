import type { DonationStatus, DonationStatusFilter } from "@/types/donation";

export const DONATION_STATUS_LABEL: Record<DonationStatus, string> = {
  PENDING: "Pending Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const DONATION_STATUS_BADGE_CLASS: Record<DonationStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export const DONATION_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: DonationStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: DONATION_STATUS_LABEL.PENDING },
  { value: "APPROVED", label: DONATION_STATUS_LABEL.APPROVED },
  { value: "REJECTED", label: DONATION_STATUS_LABEL.REJECTED },
];

export const EMPTY_DONATION_FILTERS = {
  donationNo: "",
  donorName: "",
  email: "",
  mobile: "",
  from: "",
  to: "",
  status: "ALL",
  minAmount: "",
  maxAmount: "",
} as const;

export const DONATIONS_PAGE_SIZE = 10;
