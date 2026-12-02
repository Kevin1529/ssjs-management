"use client";

import { useCallback, useState } from "react";
import { formatRupees } from "@/lib/format";
import { getErrorMessage } from "@/lib/errors";
import { donationService } from "@/services/donation.service";
import type { Donation } from "@/types/donation";

export interface Notice {
  tone: "success" | "error";
  text: string;
}

interface Options {
  /** Called after a successful decision so the caller can reload its data. */
  onChanged: () => Promise<unknown> | void;
  onNotice: (notice: Notice) => void;
}

/** Approve / reject / resend actions shared by the donation list and detail pages. */
export function useDonationReview({ onChanged, onNotice }: Options) {
  const [pendingId, setPendingId] = useState("");

  const run = useCallback(
    async (id: string, task: () => Promise<Notice>, fallback: string) => {
      setPendingId(id);
      try {
        onNotice(await task());
        await onChanged();
        return true;
      } catch (error) {
        onNotice({ tone: "error", text: getErrorMessage(error, fallback) });
        return false;
      } finally {
        setPendingId("");
      }
    },
    [onChanged, onNotice],
  );

  const approve = useCallback(
    async (donation: Donation) => {
      const confirmed = window.confirm(
        `Approve ${donation.donationNo} (${formatRupees(donation.totalAmount)}) from ${donation.donor.fullName}?\n\n` +
          `Confirm UTR ${donation.utrNumber} appears in the bank statement. A certificate will be generated and emailed.`,
      );
      if (!confirmed) return false;

      return run(
        donation._id,
        async () => {
          const response = await donationService.approve(donation._id);
          // A saved approval whose email failed is a warning, not a failure.
          return { tone: response.emailSent ? "success" : "error", text: response.message };
        },
        "Approval failed.",
      );
    },
    [run],
  );

  const reject = useCallback(
    (donation: Donation, reason: string) =>
      run(
        donation._id,
        async () => {
          const response = await donationService.reject(donation._id, reason.trim());
          return { tone: response.emailSent ? "success" : "error", text: response.message };
        },
        "Rejection failed.",
      ),
    [run],
  );

  const resend = useCallback(
    (donation: Donation) =>
      run(
        donation._id,
        async () => {
          const response = await donationService.resendCertificate(donation._id);
          return { tone: "success", text: response.message };
        },
        "Unable to resend the certificate.",
      ),
    [run],
  );

  return { pendingId, isBusy: pendingId !== "", approve, reject, resend };
}
