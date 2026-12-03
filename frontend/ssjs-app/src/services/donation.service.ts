import { apiRequest, apiRequestBlob } from "@/lib/api";
import type {
  CategoryListResponse,
  CategoryMutationResponse,
  CreateDonationPayload,
  CreateDonationResponse,
  DonationConfigResponse,
  DonationDetailsResponse,
  DonationListParams,
  DonationListResponse,
  DonationReviewResponse,
  ResendReceiptResponse,
  UploadReceiptResponse,
} from "@/types/donation";

const idPath = (id: string) => encodeURIComponent(id);

export const donationService = {
  // --- public ---------------------------------------------------------------

  getConfig() {
    return apiRequest<DonationConfigResponse>("/donations/config", {}, { silent: true });
  },

  uploadReceipt(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<UploadReceiptResponse>(
      "/donations/receipt",
      { method: "POST", body: formData },
      { silent: true },
    );
  },

  create(payload: CreateDonationPayload) {
    return apiRequest<CreateDonationResponse>(
      "/donations",
      { method: "POST", body: JSON.stringify(payload) },
      { silent: true },
    );
  },

  // --- admin ----------------------------------------------------------------

  list({ page, limit, ...filters }: DonationListParams) {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });

    // Only send filters that have a value; "ALL" is the server default.
    Object.entries(filters).forEach(([key, value]) => {
      const text = value.trim();
      if (text && !(key === "status" && text === "ALL")) query.set(key, text);
    });

    return apiRequest<DonationListResponse>(`/admin/donations?${query}`);
  },

  getById(id: string) {
    return apiRequest<DonationDetailsResponse>(`/admin/donations/${idPath(id)}`);
  },

  approve(id: string) {
    return apiRequest<DonationReviewResponse>(`/admin/donations/${idPath(id)}/approve`, {
      method: "PATCH",
    });
  },

  reject(id: string, reason: string) {
    return apiRequest<DonationReviewResponse>(`/admin/donations/${idPath(id)}/reject`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  },

  resendReceipt(id: string) {
    return apiRequest<ResendReceiptResponse>(
      `/admin/donations/${idPath(id)}/resend-receipt`,
      { method: "POST" },
    );
  },

  // --- categories -------------------------------------------------------------

  listCategories() {
    return apiRequest<CategoryListResponse>("/admin/donation-categories");
  },

  createCategory(payload: { name: string; nameGu: string }) {
    return apiRequest<CategoryMutationResponse>("/admin/donation-categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateCategory(id: string, payload: { name: string; nameGu: string }) {
    return apiRequest<CategoryMutationResponse>(`/admin/donation-categories/${idPath(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteCategory(id: string) {
    return apiRequest<CategoryMutationResponse>(`/admin/donation-categories/${idPath(id)}`, {
      method: "DELETE",
    });
  },

  getPaymentProofBlob(id: string) {
    return apiRequestBlob(`/admin/donations/${idPath(id)}/receipt`);
  },

  getDonationReceiptBlob(id: string) {
    return apiRequestBlob(`/admin/donations/${idPath(id)}/donation-receipt`);
  },
};
