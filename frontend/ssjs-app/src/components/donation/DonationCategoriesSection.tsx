import CategoryName from "@/components/ui/CategoryName";
import { useState } from "react";
import { X } from "lucide-react";
import SelectField from "@/components/form/SelectField";
import TextField from "@/components/form/TextField";
import {
  amountErrorKey,
  type DonationFormErrors,
  type DonationFormValues,
} from "@/lib/donation-form";
import { formatRupees } from "@/lib/format";
import type { DonationConfig } from "@/types/donation";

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
  // Gentle hint (not an error) when the donor picks a cause they already added.
  const [notice, setNotice] = useState("");

  const selectedCategories = values.selected
    .map((code) => config.categories.find((category) => category.code === code))
    .filter((category): category is DonationConfig["categories"][number] =>
      Boolean(category),
    );
  // Every cause stays in the list; ones already added are marked, not hidden.
  const options = config.categories.map((category) => {
    const name = category.labelGu
      ? `${category.label} — ${category.labelGu}`
      : category.label;
    return {
      value: category.code,
      label: values.selected.includes(category.code) ? `${name} (added)` : name,
    };
  });

  const focusAmount = (code: string) => {
    window.setTimeout(
      () => document.getElementById(`donation-amount-${code}`)?.focus(),
      50,
    );
  };

  const addCategory = (code: string) => {
    const existing = config.categories.find(
      (category) => category.code === code,
    );

    if (values.selected.includes(code)) {
      // Never add twice: point the donor at the amount they can still change.
      setNotice(
        `${existing?.label ?? "This cause"} is already added. You can enter or change its amount below.`,
      );
      focusAmount(code);
      return;
    }

    setNotice("");
    onToggle(code);
    focusAmount(code);
  };

  const removeCategory = (code: string) => {
    setNotice("");
    onToggle(code);
    onAmountChange(code, "");
  };

  return (
    <div>
      <p className="mb-4 text-sm text-gray-500">
        Add one or more causes. Minimum donation per cause is{" "}
        {formatRupees(config.minAmount)}.
      </p>

      <SelectField
        label="Add a cause"
        required
        value=""
        placeholder="Select a cause to add…"
        options={options}
        onChange={addCategory}
        error={showErrors && errors.categories ? errors.categories : undefined}
      />

      {notice && (
        <p
          role="status"
          className="mt-2 text-sm text-brand"
        >
          {notice}
        </p>
      )}

      {selectedCategories.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-gray-500">
          No cause selected yet. Choose one from the list above.
        </p>
      ) : (
        <ul
          className="mt-4 space-y-3"
          aria-label="Selected causes"
        >
          {selectedCategories.map((category) => {
            const amountText = values.amounts[category.code] ?? "";
            const amountId = `donation-amount-${category.code}`;
            // Show amount problems as the donor types, not only after pressing submit.
            const error =
              showErrors || amountText !== ""
                ? errors[amountErrorKey(category.code)]
                : undefined;
            const otherDescriptionError =
              category.requiresDescription &&
              (showErrors || values.otherDescription !== "")
                ? errors.otherDescription
                : undefined;

            return (
              <li
                key={category.code}
                className="rounded-xl border border-brand-accent bg-brand-tint/60 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <CategoryName
                    className="min-w-0 text-sm font-medium text-ink-strong"
                    label={category.label}
                    labelGu={category.labelGu}
                  />
                  <button
                    type="button"
                    onClick={() => removeCategory(category.code)}
                    aria-label={`Remove ${category.label}`}
                    title="Remove"
                    className="shrink-0 rounded-lg p-2 text-gray-500 transition hover:bg-white hover:text-red-600"
                  >
                    <X
                      size={18}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="mt-3">
                  <label
                    htmlFor={amountId}
                    className="sr-only"
                  >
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
                      value={amountText}
                      onChange={(event) =>
                        onAmountChange(category.code, event.target.value)
                      }
                      placeholder={`Amount (min ${config.minAmount})`}
                      aria-invalid={Boolean(error)}
                      style={error ? { borderColor: "#dc2626" } : undefined}
                      className="input pl-8"
                    />
                  </div>
                  {error && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-red-600"
                    >
                      {error}
                    </p>
                  )}
                </div>

                {category.requiresDescription && (
                  <div className="mt-4">
                    <TextField
                      label="What would you like to support?"
                      error={otherDescriptionError}
                      value={values.otherDescription}
                      maxLength={config.otherDescriptionMaxLength}
                      onChange={(event) =>
                        onOtherDescriptionChange(event.target.value)
                      }
                      required
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div
        className="mt-5 flex items-center justify-between rounded-xl bg-brand px-5 py-4 text-white"
        aria-live="polite"
      >
        <span className="text-sm font-medium">Total donation</span>
        <span
          className="text-2xl font-semibold"
          data-testid="donation-total"
        >
          {formatRupees(total)}
        </span>
      </div>
    </div>
  );
}
