import { CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import type { CreateDonationResponse } from "@/types/donation";

interface Props {
  result: CreateDonationResponse;
  onClose: () => void;
}

export default function DonationSuccess({ result, onClose }: Props) {
  return (
    <div className="px-6 py-10 text-center sm:px-10">
      <CheckCircle2 className="mx-auto text-green-600" size={52} aria-hidden="true" />
      <h3 className="mt-4 text-xl font-semibold text-brand">Donation submitted</h3>

      <p className="mx-auto mt-4 inline-block rounded-xl bg-brand-tint px-5 py-3 text-sm text-gray-600">
        Donation Reference Number
        <span className="mt-1 block text-lg font-semibold tracking-wide text-brand">
          {result.donationNo}
        </span>
      </p>

      {/* Server-provided wording, shown verbatim so the text is defined in one place. */}
      <p role="status" className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-gray-600">
        {result.message}
      </p>

      <Button className="mt-8" onClick={onClose}>
        Close
      </Button>
    </div>
  );
}
