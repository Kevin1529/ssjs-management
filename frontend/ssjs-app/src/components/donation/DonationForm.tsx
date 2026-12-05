"use client";

import { HeartHandshake } from "lucide-react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import type { useDonationForm } from "@/hooks/useDonationForm";
import { formatRupees } from "@/lib/format";
import DonationCategoriesSection from "./DonationCategoriesSection";
import DonationSuccess from "./DonationSuccess";
import DonorDetailsSection from "./DonorDetailsSection";
import PaymentDetailsSection from "./PaymentDetailsSection";
import PaymentProofSection from "./PaymentProofSection";

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line-soft px-6 py-6 first:border-t-0 sm:px-8">
      <h3 className="mb-4 flex items-center gap-3 font-semibold text-brand">
        <span
          aria-hidden="true"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs text-white"
        >
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** The one scrollable region of the dialog; overscroll-contain stops the page behind from moving. */
const SCROLL_AREA = "min-h-0 flex-1 overflow-y-auto overscroll-contain [scroll-behavior:auto]";

interface DonationFormProps {
  form: ReturnType<typeof useDonationForm>;
  onClose: () => void;
}

export default function DonationForm({ form, onClose }: DonationFormProps) {
  if (form.result) {
    return (
      <div className={SCROLL_AREA}>
        <DonationSuccess result={form.result} onClose={onClose} />
      </div>
    );
  }

  if (form.configLoading) {
    return (
      <div className="flex min-h-[18rem] flex-1 items-center justify-center" role="status" aria-label="Loading donation form">
        <Spinner size={28} />
      </div>
    );
  }

  if (!form.config) {
    return (
      <div className="space-y-4 p-8">
        <Alert>{form.configError || "Unable to load donation details."}</Alert>
        <Button variant="secondary" onClick={form.reloadConfig}>
          Try again
        </Button>
      </div>
    );
  }

  const { config } = form;

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const formElement = event.currentTarget;
        void form.submit();
        // Errors render on the next paint; then bring the first one into view.
        window.setTimeout(() => {
          formElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        }, 50);
      }}
    >
      <div className={SCROLL_AREA}>
      <Step number={1} title="Donor details">
        <DonorDetailsSection
          values={form.values}
          errors={form.errors}
          showErrors={form.showErrors}
          onChange={form.setText}
        />
      </Step>

      <Step number={2} title="Choose where to donate">
        <DonationCategoriesSection
          config={config}
          values={form.values}
          errors={form.errors}
          showErrors={form.showErrors}
          total={form.total}
          onToggle={form.toggleCategory}
          onAmountChange={form.setAmount}
          onOtherDescriptionChange={(value) => form.setText("otherDescription", value)}
        />
      </Step>

      <Step number={3} title="Make the payment">
        {form.amountsReady ? (
          <PaymentDetailsSection config={config} total={form.total} />
        ) : (
          <p className="rounded-xl bg-surface-muted px-4 py-5 text-sm text-gray-500">
            Select a cause and enter the amount (minimum {formatRupees(config.minAmount)}) to see
            the QR code and bank details.
          </p>
        )}
      </Step>

      <Step number={4} title="Submit payment proof">
        <PaymentProofSection
          values={form.values}
          errors={form.errors}
          showErrors={form.showErrors}
          receiptError={form.receiptError}
          disabled={form.submitting}
          onUtrChange={(value) => form.setText("utrNumber", value)}
          onReceiptChange={form.setReceipt}
        />
      </Step>
      </div>

      <div className="shrink-0 border-t border-line bg-white px-6 py-4 sm:px-8">
        {form.submitError && <Alert className="mb-3">{form.submitError}</Alert>}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Total: <strong className="text-brand">{formatRupees(form.total)}</strong>
          </p>
          <Button
            type="submit"
            size="lg"
            loading={form.submitting}
            loadingText="Submitting..."
            icon={<HeartHandshake size={18} aria-hidden="true" />}
          >
            Submit donation
          </Button>
        </div>
      </div>
    </form>
  );
}
