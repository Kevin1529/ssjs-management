"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import DonationsFilters from "@/components/admin/donations/DonationsFilters";
import DonationsTable from "@/components/admin/donations/DonationsTable";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import RejectDialog from "@/components/admin/RejectDialog";
import Alert from "@/components/ui/Alert";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import Spinner from "@/components/ui/Spinner";
import { useDonationReview, type Notice } from "@/hooks/useDonationReview";
import { useDonations } from "@/hooks/useDonations";
import type { Donation } from "@/types/donation";

export default function DonationManagementPage() {
  const router = useRouter();
  const donations = useDonations();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [rejecting, setRejecting] = useState<Donation | null>(null);
  const [reason, setReason] = useState("");

  const review = useDonationReview({
    onChanged: donations.refresh,
    onNotice: setNotice,
  });

  const closeReject = useCallback(() => {
    setRejecting(null);
    setReason("");
  }, []);

  useResetOnLeave(closeReject);

  const confirmReject = async () => {
    if (!rejecting) return;
    const ok = await review.reject(rejecting, reason);
    if (ok) closeReject();
  };

  return (
    <main className="min-h-screen bg-canvas">
      <AdminPageHeader
        title="Donation Management"
        onRefresh={donations.refresh}
        refreshing={donations.loading}
      />

      <div className="p-5 sm:p-9">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-brand">Donation Requests</h2>
          <p className="mt-2 text-sm text-gray-500">
            Verify each payment against the bank statement, then approve or reject.
          </p>
        </div>

        <DonationsFilters
          filters={donations.filters}
          hasFilters={donations.hasFilters}
          onChange={donations.setFilter}
          onClear={donations.clearFilters}
        />

        {donations.error && <Alert className="mb-5">{donations.error}</Alert>}
        {notice && <Alert tone={notice.tone} className="mb-5">{notice.text}</Alert>}

        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="border-b border-line-soft p-5">
            <h3 className="font-semibold text-brand">All donations</h3>
            <p className="mt-1 text-xs text-gray-400">
              Showing {donations.donations.length} of {donations.totalCount} matching donations
            </p>
          </div>

          {donations.loading ? (
            <div className="flex justify-center p-16">
              <Spinner />
            </div>
          ) : donations.donations.length === 0 ? (
            <EmptyState
              icon={HeartHandshake}
              title="No donations found"
              description="Try changing or clearing your filters."
            />
          ) : (
            <>
              <DonationsTable
                donations={donations.donations}
                busyId={review.pendingId}
                approveDisabled={Boolean(rejecting)}
                onView={(donation) => router.push(`/admin/donations/${donation._id}`)}
                onApprove={(donation) => void review.approve(donation)}
                onReject={setRejecting}
              />
              <Pagination
                page={donations.page}
                totalPages={donations.totalPages}
                disabled={donations.loading}
                onPageChange={donations.setPage}
              />
            </>
          )}
        </section>
      </div>

      {review.dialog}

      {rejecting && (
        <RejectDialog
          title="Reject donation"
          description={`Enter the reason for rejecting ${rejecting.donationNo}. It is mandatory and will be emailed to the donor.`}
          placeholder="e.g. Payment not found in the bank statement for this UTR."
          reason={reason}
          onReasonChange={setReason}
          onCancel={closeReject}
          onConfirm={() => void confirmReject()}
          busy={review.isBusy}
        />
      )}
    </main>
  );
}
