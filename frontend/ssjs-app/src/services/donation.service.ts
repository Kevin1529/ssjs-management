import { apiRequest, apiRequestBlob } from "@/lib/api";
import type {
  CreateDonationPayload,
  CreateDonationResponse,
  DonationConfigResponse,
  DonationDetailsResponse,
  DonationListParams,
  DonationListResponse,
  DonationReviewResponse,
  ResendCertificateResponse,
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

  resendCertificate(id: string) {
    return apiRequest<ResendCertificateResponse>(
      `/admin/donations/${idPath(id)}/resend-certificate`,
      { method: "POST" },
    );
  },

  getReceiptBlob(id: string) {
    return apiRequestBlob(`/admin/donations/${idPath(id)}/receipt`);
  },

  getCertificateBlob(id: string) {
    return apiRequestBlob(`/admin/donations/${idPath(id)}/certificate`);
  },
};
