import { apiRequest } from "@/lib/api";
import type { ActiveRole } from "@/lib/active-role";
import { saveSession, type SessionGrant } from "@/lib/session-store";

interface ExtendResponse {
  success: boolean;
  message: string;
  session: SessionGrant;
}

export const sessionService = {
  /** "Stay signed in": the server issues a fresh token; we store the new end time. */
  async extend(role: ActiveRole) {
    const path = role === "admin" ? "/admin/session/refresh" : "/auth/session/refresh";
    // Silent: no full-screen loader. skipAuthEvent: the caller handles a 401 itself.
    const response = await apiRequest<ExtendResponse>(path, { method: "POST" }, { silent: true, skipAuthEvent: true });
    saveSession(role, response.session);
    return response.session;
  },
};
