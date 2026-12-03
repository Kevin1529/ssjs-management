import mongoose, { Schema, Document } from "mongoose";

export interface IDonationCategory extends Document {
  /** Stable machine code, generated from the name on creation and never changed. */
  code: string;
  /** English name. This is what receipts, PDFs and emails print. */
  name: string;
  /** Optional Gujarati name, shown beside the English one on the website. */
  nameGu: string;
  /** True only for the built-in "Others" category: cannot be removed. */
  isSystem: boolean;
  /** Donor must describe the cause when this category is chosen. */
  requiresDescription: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const DonationCategorySchema = new Schema<IDonationCategory>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    nameGu: { type: String, default: "", trim: true },
    isSystem: { type: Boolean, default: false },
    requiresDescription: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true },
);

export default mongoose.model<IDonationCategory>("DonationCategory", DonationCategorySchema);
