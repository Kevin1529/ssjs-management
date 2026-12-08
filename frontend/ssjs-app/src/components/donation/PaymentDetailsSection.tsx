import { useState } from "react";
import { Check, Copy, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Alert from "@/components/ui/Alert";
import { buttonClasses } from "@/components/ui/Button";
import { buildUpiLink } from "@/lib/donation-form";
import { formatRupees } from "@/lib/format";
import type { DonationConfig } from "@/types/donation";

interface Props {
  config: DonationConfig;
  total: number;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the value is still visible to copy by hand.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="rounded-lg p-1.5 text-brand-muted transition hover:bg-brand-tint hover:text-brand"
    >
      {copied ? (
        <Check
          size={15}
          aria-hidden="true"
        />
      ) : (
        <Copy
          size={15}
          aria-hidden="true"
        />
      )}
    </button>
  );
}

export default function PaymentDetailsSection({ config, total }: Props) {
  const { payment } = config;
  // The configured QR image can fail (wrong URL, server down); then fall back to a UPI QR.
  const [imageFailed, setImageFailed] = useState(false);

  if (!config.paymentConfigured) {
    return (
      <Alert>
        Online payment details are not available right now. Please contact us.
      </Alert>
    );
  }
  const upiLink = payment.upiId
    ? buildUpiLink(payment.upiId, payment.accountName, total, "Donation")
    : null;
  const showImage = Boolean(payment.qrImageUrl) && !imageFailed;
  const showUpiQr = !showImage && Boolean(upiLink);

  const rows: Array<[string, string]> = [
    ["Account name", payment.accountName],
    ["Bank name", payment.bankName],
    ["Account number", payment.accountNumber],
    ["IFSC code", payment.ifsc],
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
      <div className="mx-auto text-center">
        <div className="flex min-h-[11rem] min-w-[11rem] items-center justify-center rounded-2xl border border-line bg-white p-3">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin-configured URL, arbitrary host
            <img
              src={payment.qrImageUrl ?? undefined}
              alt="Payment QR code"
              className="h-44 w-44 object-contain"
              onError={() => setImageFailed(true)}
            />
          ) : showUpiQr && upiLink ? (
            <QRCodeSVG
              value={upiLink}
              size={176}
              level="M"
              title="UPI payment QR code"
            />
          ) : (
            <p className="max-w-[10rem] text-xs text-gray-500">
              {imageFailed
                ? "The QR image could not be loaded. Please use the bank details."
                : "QR code is not available. Please use the bank details."}
            </p>
          )}
        </div>
        {(showImage || showUpiQr) && (
          <p className="mt-2 text-xs text-gray-500">
            {showUpiQr
              ? `Scan to pay exactly ${formatRupees(total)}`
              : `Scan and pay ${formatRupees(total)}`}
          </p>
        )}
        {/* UPI links only open an app on phones and tablets, so hide it on desktop. */}
        {upiLink && (
          <a
            href={upiLink}
            className={`${buttonClasses({ variant: "primary", fullWidth: true })} mt-4 lg:hidden`}
          >
            <Smartphone size={17} aria-hidden="true" />
            Pay using UPI app
          </a>
        )}
      </div>

      <dl className="rounded-2xl border border-line bg-white">
        {rows.map(([label, value], index) => (
          <div
            key={label}
            className={`flex items-center justify-between gap-3 px-4 py-3 ${index ? "border-t border-line-soft" : ""}`}
          >
            <div className="min-w-0">
              <dt className="text-xs text-gray-400">{label}</dt>
              <dd className="mt-0.5 break-words text-sm font-medium text-ink-strong">
                {value}
              </dd>
            </div>
            <CopyButton
              value={value}
              label={label}
            />
          </div>
        ))}
      </dl>
    </div>
  );
}
