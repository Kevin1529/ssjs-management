import { apiRequest } from "@/lib/api";
import { clearSession, saveSession } from "@/lib/session-store";
import type { UploadType } from "@/types/user";
import type { UploadResponse } from "@/services/user.service";
import type {
  AddMemberPayload,
  AdminActionResponse,
  AdminDashboardStatsResponse,
  AdminUserDetailsResponse,
  AllUsersParams,
  AllUsersResponse,
  ApiMessage,
  LoginResponse,
  PendingUsersResponse,
} from "@/types/admin";

const userPath = (userId: string) => encodeURIComponent(userId);

export const adminService = {
  async login(email: string, password: string) {
    const response = await apiRequest<LoginResponse>("/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    saveSession("admin", response.session);
    return response;
  },

  async logout() {
    const response = await apiRequest<ApiMessage>("/admin/logout", { method: "POST" });
    clearSession("admin");
    return response;
  },

  getPendingUsers() {
    return apiRequest<PendingUsersResponse>("/admin/pending-users");
  },

  getUserDetails(userId: string) {
    return apiRequest<AdminUserDetailsResponse>(`/admin/users/${userPath(userId)}`);
  },

  approveUser(userId: string) {
    return apiRequest<AdminActionResponse>(`/admin/approve/${userPath(userId)}`, {
      method: "PATCH",
    });
  },

  updateMobileNumber(userId: string, mobileNumber: string) {
    return apiRequest<ApiMessage & { mobileNumber: string }>(
      `/admin/users/${userPath(userId)}/update-mobile-number`,
      { method: "PATCH", body: JSON.stringify({ mobileNumber }) },
      { silent: true },
    );
  },

  rejectUser(userId: string, reason: string) {
    return apiRequest<AdminActionResponse>(`/admin/reject/${userPath(userId)}`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    });
  },

  createMember(payload: AddMemberPayload) {
    return apiRequest<AdminActionResponse>("/admin/add-members", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  uploadFile(file: File, type: UploadType) {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<UploadResponse>(`/admin/upload?type=${type}`, {
      method: "POST",
      body: formData,
    });
  },

  getDashboardStats() {
    return apiRequest<AdminDashboardStatsResponse>("/admin/dashboard/stats");
  },

  getAllUsers({ page, limit, search, status }: AllUsersParams) {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      search: search || "",
      status: status || "ALL",
    });

    return apiRequest<AllUsersResponse>(`/admin/all-users?${query}`);
  },
};
