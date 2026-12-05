import { Eye } from "lucide-react";
import Button from "@/components/ui/Button";
import DonationStatusBadge from "@/components/ui/DonationStatusBadge";
import { formatDateTime } from "@/lib/date-format";
import { formatRupees } from "@/lib/format";
import type { Donation } from "@/types/donation";

const columns = [
  "Donation No.",
  "Donor name",
  "Email",
  "Mobile",
  "Amount",
  "UTR number",
  "Status",
  "Submitted",
];

interface Props {
  donations: Donation[];
  busyId: string;
  /** Blocks Approve everywhere, e.g. while a rejection is being written. */
  approveDisabled?: boolean;
  onView: (donation: Donation) => void;
  onApprove: (donation: Donation) => void;
  onReject: (donation: Donation) => void;
}

export default function DonationsTable({ donations, busyId, approveDisabled = false, onView, onApprove, onReject }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px] text-left">
        <thead className="bg-surface-muted text-xs text-gray-500">
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col" className="px-4 py-4 font-medium">
                {column}
              </th>
            ))}
            <th scope="col" className="px-4 py-4 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-line-soft">
          {donations.map((donation) => {
            const busy = busyId === donation._id;

            return (
              <tr key={donation._id} className="hover:bg-surface-muted">
                <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-brand">
                  {donation.donationNo}
                </td>
                <td className="min-w-[140px] px-4 py-4 text-sm text-ink-strong">{donation.donor.fullName}</td>
                <td className="max-w-[200px] px-4 py-4 text-sm text-gray-600">
                  <span className="block truncate" title={donation.donor.email}>
                    {donation.donor.email}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-600">
                  {donation.donor.mobileNumber}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-ink-strong">
                  {formatRupees(donation.totalAmount)}
                </td>
                <td className="px-4 py-4 font-mono text-xs text-gray-600">{donation.utrNumber}</td>
                <td className="px-4 py-4">
                  <DonationStatusBadge status={donation.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-500">
                  {formatDateTime(donation.createdAt) || "-"}
                </td>
                <td className="px-4 py-4">
                  <div className="flex min-w-[170px] flex-wrap justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onView(donation)}
                      icon={<Eye size={15} />}
                    >
                      View
                    </Button>
                    {donation.status === "PENDING" && (
                      <>
                        <Button
                          size="sm"
                          disabled={busy || approveDisabled}
                          onClick={() => onApprove(donation)}
                          aria-label={`Approve ${donation.donationNo}`}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          disabled={busy}
                          onClick={() => onReject(donation)}
                          aria-label={`Reject ${donation.donationNo}`}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
