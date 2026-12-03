import { cn } from "@/lib/cn";
import TextField from "@/components/form/TextField";
import { amountErrorKey, type DonationFormErrors, type DonationFormValues } from "@/lib/donation-form";
import { formatRupees } from "@/lib/format";
import type { DonationConfig } from "@/types/donation";
import { Field } from "./FieldError";

interface Props {
  config: DonationConfig;
  values: DonationFormValues;
  errors: DonationFormErrors;
  showErrors: boolean;
  total: number;
  onToggle: (code: string) => void;
  onAmountChange: (code: string, value: string) => void;
  onOtherDescriptionChange: (value: string) => void;
}

export default function DonationCategoriesSection({
  config,
  values,
  errors,
  showErrors,
  total,
  onToggle,
  onAmountChange,
  onOtherDescriptionChange,
}: Props) {
  return (
    <div>
      <p className="mb-4 text-sm text-gray-500">
        Choose one or more causes. Minimum donation per cause is {formatRupees(config.minAmount)}.
      </p>

      <ul className="space-y-3">
        {config.categories.map((category) => {
          const checked = values.selected.includes(category.code);
          const amountText = values.amounts[category.code] ?? "";
          const amountId = `donation-amount-${category.code}`;
          // Show amount problems as the donor types, not only after pressing submit.
          const error =
            checked && (showErrors || amountText !== "")
              ? errors[amountErrorKey(category.code)]
              : undefined;
          const otherDescriptionError =
            checked &&
            category.requiresDescription &&
            (showErrors || values.otherDescription !== "")
              ? errors.otherDescription
              : undefined;

          return (
            <li
              key={category.code}
              className={cn(
                "rounded-xl border p-4 transition",
                checked ? "border-brand-accent bg-brand-tint/60" : "border-line bg-white",
              )}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink-strong">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(category.code)}
                    className="h-5 w-5 rounded border-line accent-brand"
                  />
                  <span>
                    {category.label}
                    {category.labelGu && (
                      <span lang="gu" className="block text-xs font-normal text-gray-500">
                        {category.labelGu}
                      </span>
                    )}
                  </span>
                </label>

                <div className="sm:w-56">
                  <label htmlFor={amountId} className="sr-only">
                    {category.label} amount in rupees
                  </label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500"
                    >
                      ₹
                    </span>
                    <input
                      id={amountId}
                      inputMode="numeric"
                      autoComplete="off"
                      disabled={!checked}
                      value={amountText}
                      onChange={(event) => onAmountChange(category.code, event.target.value)}
                      placeholder={checked ? `Min ${config.minAmount}` : "Amount"}
                      aria-invalid={Boolean(error)}
                      className="input pl-8 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              {checked && category.requiresDescription && (
                <Field error={otherDescriptionError} className="mt-4">
                  <TextField
                    label="What would you like to support? *"
                    value={values.otherDescription}
                    maxLength={config.otherDescriptionMaxLength}
                    onChange={(event) => onOtherDescriptionChange(event.target.value)}
                    aria-invalid={Boolean(otherDescriptionError)}
                    required
                  />
                </Field>
              )}

              {error && (
                <p role="alert" className="mt-2 text-xs text-red-600 sm:text-right">
                  {error}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {showErrors && errors.categories && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {errors.categories}
        </p>
      )}

      <div
        className="mt-5 flex items-center justify-between rounded-xl bg-brand px-5 py-4 text-white"
        aria-live="polite"
      >
        <span className="text-sm font-medium">Total donation</span>
        <span className="text-2xl font-semibold" data-testid="donation-total">
          {formatRupees(total)}
        </span>
      </div>
    </div>
  );
}
