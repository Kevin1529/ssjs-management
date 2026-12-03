export type DonationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type DonationStatusFilter = "ALL" | DonationStatus;

export interface DonationCategoryOption {
  code: string;
  /** English name (what receipts print). */
  label: string;
  /** Gujarati name, empty when not set. */
  labelGu?: string;
  requiresDescription: boolean;
}

/** A donation category as managed by admins. */
export interface ManagedDonationCategory {
  _id: string;
  code: string;
  name: string;
  nameGu: string;
  isSystem: boolean;
  requiresDescription: boolean;
  sortOrder: number;
}

export interface CategoryListResponse {
  success: boolean;
  categories: ManagedDonationCategory[];
}

export interface CategoryMutationResponse {
  success: boolean;
  message: string;
  category?: ManagedDonationCategory;
}

export interface DonationPaymentInfo {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string | null;
  qrImageUrl: string | null;
}

export interface DonationConfig {
  minAmount: number;
  maxAmount: number;
  otherDescriptionMaxLength: number;
  categories: DonationCategoryOption[];
  paymentConfigured: boolean;
  payment: DonationPaymentInfo;
  organisation: {
    name: string;
    supportEmail: string;
    supportPhone: string | null;
  };
}

export interface DonationConfigResponse {
  success: boolean;
  config: DonationConfig;
}

export interface UploadReceiptResponse {
  success: boolean;
  receiptId: string;
}

export interface DonationLine {
  code: string;
  label: string;
  /** Gujarati name saved with the donation; absent on older donations. */
  labelGu?: string;
  amount: number;
}

export interface CreateDonationPayload {
  fullName: string;
  email: string;
  mobileNumber: string;
  address: string;
  categories: Array<{ code: string; amount: number; otherDescription?: string }>;
  utrNumber: string;
  receiptId: string;
}

export interface CreateDonationResponse {
  success: boolean;
  message: string;
  donationNo: string;
  totalAmount: number;
  status: DonationStatus;
}

export interface Donation {
  _id: string;
  donationNo: string;
  donor: {
    fullName: string;
    email: string;
    mobileNumber: string;
    address: string;
  };
  categories: DonationLine[];
  totalAmount: number;
  utrNumber: string;
  receiptMimeType: string;
  status: DonationStatus;
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  donationReceiptEmailedAt?: string;
  lastEmailError?: string;
}

export interface DonationFilters {
  donationNo: string;
  donorName: string;
  email: string;
  mobile: string;
  from: string;
  to: string;
  status: DonationStatusFilter;
  minAmount: string;
  maxAmount: string;
}

export interface DonationListParams extends DonationFilters {
  page: number;
  limit: number;
}

export interface DonationListResponse {
  success: boolean;
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  donations: Donation[];
}

export interface DonationDetailsResponse {
  success: boolean;
  donation: Donation;
}

export interface DonationReviewResponse {
  success: boolean;
  message: string;
  emailSent: boolean;
  donation: Donation;
}

export interface ResendReceiptResponse {
  success: boolean;
  message: string;
  emailSent: boolean;
}
