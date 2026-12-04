import { apiRequest } from "@/lib/api";
import { clearSession, saveSession } from "@/lib/session-store";
import type { ApiMessage, LoginResponse } from "@/types/admin";

export const authService = {
  sendOtp(mobileNumber: string) {
    return apiRequest<ApiMessage>("/auth/send-otp", {
      method: "POST",
      body: JSON.stringify({ mobileNumber }),
    });
  },

  async verifyOtp(mobileNumber: string, otp: string) {
    const response = await apiRequest<LoginResponse>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ mobileNumber, otp }),
    });
    saveSession("user", response.session);
    return response;
  },

  async logout() {
    const response = await apiRequest<ApiMessage>("/auth/logout", { method: "POST" });
    clearSession("user");
    return response;
  },
};
