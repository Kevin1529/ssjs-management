"use client";

import { useCallback, useState } from "react";
import { BadgeCheck, CheckCircle2, Clock3, ShieldAlert, XCircle } from "lucide-react";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import RejectDialog from "@/components/admin/RejectDialog";
import Button from "@/components/ui/Button";
import { humanizeStatus } from "@/lib/format";
import type { User } from "@/types/user";

interface ReviewPanelProps {
  user: User;
  busy: boolean;
  onApprove: () => void;
  /** Resolves true when the rejection succeeded (closes the form). */
  onReject: (reason: string) => Promise<boolean>;
}

function ResolvedStatus({ status }: { status: User["status"] }) {
  const icon =
    status === "APPROVED" ? (
      <BadgeCheck className="text-green-600" size={19} />
    ) : status === "REJECTED" ? (
      <ShieldAlert className="text-red-600" size={19} />
    ) : (
      <Clock3 size={19} />
    );

  return (
    <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
      {icon}
      This application is currently {humanizeStatus(status).toLowerCase()}.
    </div>
  );
}

export default function ReviewPanel({ user, busy, onApprove, onReject }: ReviewPanelProps) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  const closeDialog = useCallback(() => {
    setRejectOpen(false);
    setReason("");
  }, []);

  useResetOnLeave(closeDialog);

  const confirmReject = async () => {
    if (await onReject(reason)) closeDialog();
  };

  return (
    <section className="mt-6 rounded-2xl border border-line bg-white p-6">
      <h3 className="font-semibold text-brand">Application review</h3>

      {user.status !== "PENDING_APPROVAL" ? (
        <ResolvedStatus status={user.status} />
      ) : (
        <>
          <p className="mt-2 text-sm text-gray-500">
            Review the applicant&apos;s details and documents before making a decision.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              disabled={busy || rejectOpen}
              onClick={onApprove}
              icon={<CheckCircle2 size={17} />}
            >
              {busy ? "Processing..." : "Approve application"}
            </Button>

            <Button
              variant="dangerOutline"
              disabled={busy}
              onClick={() => setRejectOpen(true)}
              icon={<XCircle size={17} />}
            >
              Reject application
            </Button>
          </div>

          {rejectOpen && (
            <RejectDialog
              applicantName={user.fullName}
              reason={reason}
              onReasonChange={setReason}
              onCancel={closeDialog}
              onConfirm={() => void confirmReject()}
              busy={busy}
            />
          )}
        </>
      )}
    </section>
  );
}
