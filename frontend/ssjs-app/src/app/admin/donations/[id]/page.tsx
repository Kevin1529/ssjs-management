"use client";

import CategoryName from "@/components/ui/CategoryName";
import { Suspense, useCallback, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  HeartHandshake,
  Mail,
  MapPin,
  Phone,
  ReceiptText,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import DonationFileButton from "@/components/admin/donations/DonationFileButton";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import RejectDialog from "@/components/admin/RejectDialog";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import DetailItem from "@/components/ui/DetailItem";
import DonationStatusBadge from "@/components/ui/DonationStatusBadge";
import ErrorScreen from "@/components/ui/ErrorScreen";
import LoadingScreen from "@/components/ui/LoadingScreen";
import SectionCard from "@/components/ui/SectionCard";
import { useDonationDetails } from "@/hooks/useDonationDetails";
import { useDonationReview, type Notice } from "@/hooks/useDonationReview";
import { formatDateTime } from "@/lib/date-format";
import { formatRupees } from "@/lib/format";
import { donationService } from "@/services/donation.service";

export default function AdminDonationDetailsPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AdminDonationDetailsContent />
    </Suspense>
  );
}

function AdminDonationDetailsContent() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { donation, loading, error, setError, reload } = useDonationDetails(id);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  const review = useDonationReview({ onChanged: reload, onNotice: setNotice });
  const closeReject = useCallback(() => {
    setRejectOpen(false);
    setReason("");
  }, []);
  useResetOnLeave(closeReject);

  if (loading && !donation) return <LoadingScreen />;

  if (!donation) {
    return error ? (
      <ErrorScreen
        message={error}
        onRetry={() => void reload()}
        icon={<ShieldAlert className="mx-auto text-red-600" size={36} aria-hidden="true" />}
      />
    ) : null;
  }

  const busy = review.pendingId === donation._id;
  const pending = donation.status === "PENDING";
  const approved = donation.status === "APPROVED";
  const receiptExt = donation.receiptMimeType === "application/pdf" ? "pdf" : "img";


  const confirmReject = async () => {
    if (await review.reject(donation, reason)) closeReject();
  };

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-4 sm:px-8">
          <p className="text-xs tracking-widest text-brand-muted">SSJMM ADMINISTRATION</p>
          <h1 className="mt-1 font-semibold text-brand">Donation details</h1>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <Button
          variant="link"
          className="mb-7 text-sm"
          onClick={() => router.push("/admin/donations")}
          icon={<ArrowLeft size={17} />}
        >
          Back to donations
        </Button>

        {error && <Alert className="mb-5">{error}</Alert>}
        {notice && <Alert tone={notice.tone} className="mb-5">{notice.text}</Alert>}
        {donation.lastEmailError && (
          <Alert className="mb-5">
            The last email to the donor failed ({donation.lastEmailError}).
            {approved && " Use “Resend receipt” to retry."}
          </Alert>
        )}

        <section className="mb-6 flex flex-col justify-between gap-5 rounded-2xl border border-line bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold text-brand">{donation.donationNo}</h2>
              <DonationStatusBadge status={donation.status} />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Submitted {formatDateTime(donation.createdAt) || "-"}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-gray-400">Total donation</p>
            <p className="text-3xl font-semibold text-brand">{formatRupees(donation.totalAmount)}</p>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard icon={User} title="Donor profile">
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="Name (as per PAN card)" value={donation.donor.fullName} />
              <DetailItem
                label="Email"
                value={donation.donor.email}
                icon={<Mail size={16} aria-hidden="true" />}
              />
              <DetailItem
                label="Mobile"
                value={donation.donor.mobileNumber}
                icon={<Phone size={16} aria-hidden="true" />}
              />
              <DetailItem
                label="Address"
                value={donation.donor.address}
                icon={<MapPin size={16} aria-hidden="true" />}
              />
            </div>
          </SectionCard>

          <SectionCard icon={ReceiptText} title="Payment information">
            <div className="grid gap-5 sm:grid-cols-2">
              <DetailItem label="UTR / transaction number" value={donation.utrNumber} />
              <DetailItem label="Amount paid" value={formatRupees(donation.totalAmount)} />
              <DetailItem label="Submitted on" value={formatDateTime(donation.createdAt)} />
              {approved && (
                <DetailItem label="Approved on" value={formatDateTime(donation.approvedAt)} />
              )}
              {approved && (
                <DetailItem
                  label="Receipt emailed"
                  value={formatDateTime(donation.donationReceiptEmailedAt) || "Not yet sent"}
                />
              )}
              {donation.status === "REJECTED" && (
                <DetailItem label="Rejected on" value={formatDateTime(donation.rejectedAt)} />
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <DonationFileButton
                label="View payment proof"
                fileName={`${donation.donationNo}-payment-proof.${receiptExt}`}
                load={() => donationService.getPaymentProofBlob(donation._id)}
                onError={setError}
              />
              {approved && (
                <DonationFileButton
                  label="View donation receipt"
                  fileName={`Donation-Receipt-${donation.donationNo}.pdf`}
                  load={() => donationService.getDonationReceiptBlob(donation._id)}
                  onError={setError}
                />
              )}
            </div>
          </SectionCard>
        </div>

        <SectionCard icon={HeartHandshake} title="Donation breakdown" className="mt-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-gray-500">
                <tr>
                  <th scope="col" className="py-2 font-medium">Category</th>
                  <th scope="col" className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {donation.categories.map((line) => (
                  <tr key={line.code}>
                    <td className="py-3 text-ink-strong">
                      <CategoryName label={line.label} labelGu={line.labelGu} />
                    </td>
                    <td className="py-3 text-right text-ink-strong">{formatRupees(line.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-line">
                  <th scope="row" className="py-3 text-left font-semibold text-brand">Total</th>
                  <td className="py-3 text-right font-semibold text-brand">
                    {formatRupees(donation.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </SectionCard>

        {donation.status === "REJECTED" && donation.rejectionReason && (
          <section className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6">
            <h3 className="font-semibold text-red-800">Rejection reason</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-red-700">
              {donation.rejectionReason}
            </p>
          </section>
        )}

        {pending && (
          <section className="mt-6 rounded-2xl border border-line bg-white p-6">
            <h3 className="font-semibold text-brand">Review</h3>
            <p className="mt-1 text-sm text-gray-500">
              Confirm UTR {donation.utrNumber} for {formatRupees(donation.totalAmount)} in the bank
              statement before approving.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                disabled={busy || rejectOpen}
                onClick={() => void review.approve(donation)}
                icon={<Check size={17} />}
              >
                Approve &amp; send receipt
              </Button>
              <Button
                variant="dangerOutline"
                disabled={busy}
                onClick={() => setRejectOpen(true)}
                icon={<X size={17} />}
              >
                Reject
              </Button>
            </div>
          </section>
        )}

        {approved && (
          <div className="mt-6">
            <Button
              variant="secondary"
              loading={busy}
              loadingText="Sending..."
              onClick={() => void review.resend(donation)}
              icon={<Mail size={17} />}
            >
              Resend receipt
            </Button>
          </div>
        )}
      </div>

      {review.dialog}

      {rejectOpen && (
        <RejectDialog
          title="Reject donation"
          description={`Enter the reason for rejecting ${donation.donationNo}. It is mandatory and will be emailed to the donor.`}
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
