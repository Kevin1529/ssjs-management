import { FileCheck2, Upload } from "lucide-react";
import FileInputButton from "@/components/form/FileInputButton";
import TextField from "@/components/form/TextField";
import { RECEIPT_ACCEPT, RECEIPT_UPLOAD } from "@/constants/upload";
import type { DonationFormErrors, DonationFormValues } from "@/lib/donation-form";
import { Field } from "./FieldError";

interface Props {
  values: DonationFormValues;
  errors: DonationFormErrors;
  showErrors: boolean;
  receiptError: string;
  disabled: boolean;
  onUtrChange: (value: string) => void;
  onReceiptChange: (file: File | null) => void;
}

export default function PaymentProofSection({
  values,
  errors,
  showErrors,
  receiptError,
  disabled,
  onUtrChange,
  onReceiptChange,
}: Props) {
  const receiptMessage = receiptError || (showErrors ? errors.receipt : undefined);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div>
        <TextField
          label="UTR / transaction number"
          error={showErrors ? errors.utrNumber : undefined}
          value={values.utrNumber}
          maxLength={40}
          autoComplete="off"
          onChange={(event) => onUtrChange(event.target.value)}
          hint="Shown in your bank or UPI app after the payment."
          required
        />
      </div>

      <Field error={receiptMessage}>
        <p className="mb-2 text-sm font-medium text-ink">Payment receipt <span aria-hidden="true" style={{ color: "#dc2626" }}>*</span></p>
        <div className="flex flex-wrap items-center gap-3">
          <FileInputButton
            accept={RECEIPT_ACCEPT}
            disabled={disabled}
            icon={<Upload size={16} aria-hidden="true" />}
            onFiles={(files) => onReceiptChange(files?.[0] ?? null)}
          >
            {values.receipt ? "Change file" : "Upload receipt"}
          </FileInputButton>

          {values.receipt && (
            <span className="inline-flex min-w-0 items-center gap-2 text-sm text-ink">
              <FileCheck2 size={16} className="shrink-0 text-green-700" aria-hidden="true" />
              <span className="truncate">{values.receipt.name}</span>
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-gray-400">{RECEIPT_UPLOAD.hint}</p>
      </Field>
    </div>
  );
}
