import mongoose, { Schema, Document, Types } from "mongoose";
import { DONATION_STATUSES, type DonationStatus } from "../constants/donation";

export interface IDonationCategoryLine {
  code: string;
  /** Snapshot of the label at submission time. */
  label: string;
  /** Snapshot of the Gujarati name, empty when the category had none. */
  labelGu?: string;
  /** Whole rupees. */
  amount: number;
}

export interface IDonation extends Document {
  donationNo: string;
  donor: {
    /** Name exactly as printed on the donor's PAN card. */
    fullName: string;
    email: string;
    mobileNumber: string;
    address: string;
  };
  categories: IDonationCategoryLine[];
  /** Always computed on the server from `categories`. */
  totalAmount: number;
  utrNumber: string;
  /**
   * Copy of `utrNumber` kept only while the donation is Pending/Approved.
   * Its unique index enforces UTR uniqueness, and clearing it on rejection lets
   * a donor resubmit a corrected request that reuses the same genuine UTR.
   */
  activeUtr?: string;
  /** Path relative to the private storage root, e.g. donation-receipts/<uuid>.pdf */
  receiptFilePath: string;
  receiptOriginalName?: string;
  receiptMimeType: string;
  status: DonationStatus;
  approvedAt?: Date;
  approvedBy?: Types.ObjectId;
  rejectedAt?: Date;
  rejectedBy?: Types.ObjectId;
  rejectionReason?: string;
  donationReceiptFilePath?: string;
  donationReceiptEmailedAt?: Date;
  /** Last email failure (approval/rejection), so admins can see and retry. */
  lastEmailError?: string;
  createdAt: Date;
  updatedAt: Date;
  id: string;
}

const CategoryLineSchema = new Schema<IDonationCategoryLine>(
  {
    code: { type: String, required: true },
    label: { type: String, required: true },
    labelGu: { type: String, default: "" },
    amount: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const DonationSchema = new Schema<IDonation>(
  {
    donationNo: { type: String, required: true, unique: true },

    donor: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      mobileNumber: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },

    categories: {
      type: [CategoryLineSchema],
      validate: [(lines: unknown[]) => lines.length > 0, "At least one category is required"],
    },

    totalAmount: { type: Number, required: true, min: 1 },

    utrNumber: { type: String, required: true, uppercase: true, trim: true },
    activeUtr: { type: String, unique: true, sparse: true },

    receiptFilePath: { type: String, required: true, unique: true },
    receiptOriginalName: String,
    receiptMimeType: { type: String, required: true },

    status: { type: String, enum: DONATION_STATUSES, default: "PENDING", required: true },

    approvedAt: Date,
    approvedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    rejectedAt: Date,
    rejectedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    rejectionReason: String,

    donationReceiptFilePath: String,
    donationReceiptEmailedAt: Date,
    lastEmailError: String,
  },
  { timestamps: true },
);

// Admin grid: newest first, optionally narrowed by status.
DonationSchema.index({ status: 1, createdAt: -1 });
DonationSchema.index({ createdAt: -1 });
DonationSchema.index({ "donor.email": 1 });
DonationSchema.index({ "donor.mobileNumber": 1 });
DonationSchema.index({ totalAmount: 1 });

export default mongoose.model<IDonation>("Donation", DonationSchema);
