"use client";

import { useCallback, useState } from "react";
import { useConfirm } from "@/hooks/useConfirm";
import { getErrorMessage } from "@/lib/errors";
import { adminService } from "@/services/admin.service";
import type { User } from "@/types/user";

interface Options {
  /** Called after a successful approve or reject (e.g. to reload data). */
  onChanged: () => Promise<unknown> | void;
  onError: (message: string) => void;
}

/** Approve/reject actions shared by the admin dashboard and detail pages. */
export function useReviewActions({ onChanged, onError }: Options) {
  const [pendingId, setPendingId] = useState("");
  const { confirm, dialog } = useConfirm();

  const run = useCallback(
    async (userId: string, action: () => Promise<void>, fallback: string) => {
      setPendingId(userId);
      try {
        await action();
        await onChanged();
        return true;
      } catch (error) {
        onError(getErrorMessage(error, fallback));
        return false;
      } finally {
        setPendingId("");
      }
    },
    [onChanged, onError],
  );

  const approve = useCallback(
    async (user: User) => {
      const name = user.fullName || "this member";
      const proceed = await confirm({
        title: "Approve member?",
        message: `Approve ${name}? A membership ID will be generated and the applicant will be notified.`,
        confirmLabel: "Approve",
      });
      if (!proceed) return false;

      let membershipId = "";
      const approved = await run(
        user._id,
        async () => {
          const result = await adminService.approveUser(user._id);
          membershipId = result.uniqueUserId || "Generated";
        },
        "Approval failed.",
      );

      if (approved) {
        await confirm({
          title: "Member approved",
          message: `${name} was approved successfully.\nMembership ID: ${membershipId}`,
          confirmLabel: "Done",
          tone: "success",
          hideCancel: true,
        });
      }
      return approved;
    },
    [run, confirm],
  );

  const reject = useCallback(
    (user: User, reason: string) =>
      run(
        user._id,
        async () => {
          await adminService.rejectUser(user._id, reason.trim());
        },
        "Rejection failed.",
      ),
    [run],
  );

  return { pendingId, isBusy: pendingId !== "", approve, reject, dialog };
}
