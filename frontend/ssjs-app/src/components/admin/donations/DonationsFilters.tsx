import { X } from "lucide-react";
import SelectField from "@/components/form/SelectField";
import TextField from "@/components/form/TextField";
import Button from "@/components/ui/Button";
import { DONATION_STATUS_FILTER_OPTIONS } from "@/constants/donation";
import type { DonationFilters } from "@/types/donation";

interface Props {
  filters: DonationFilters;
  hasFilters: boolean;
  onChange: <K extends keyof DonationFilters>(key: K, value: DonationFilters[K]) => void;
  onClear: () => void;
}

const inputClass = "min-h-11";

export default function DonationsFilters({ filters, hasFilters, onChange, onClear }: Props) {
  return (
    <section aria-label="Donation filters" className="mb-6 rounded-2xl border border-line bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField
          label="Donation number"
          value={filters.donationNo}
          onChange={(event) => onChange("donationNo", event.target.value)}
          placeholder="DON-2026-000001"
          inputClassName={inputClass}
        />
        <TextField
          label="Donor name"
          value={filters.donorName}
          onChange={(event) => onChange("donorName", event.target.value)}
          inputClassName={inputClass}
        />
        <TextField
          label="Email"
          value={filters.email}
          onChange={(event) => onChange("email", event.target.value)}
          inputClassName={inputClass}
        />
        <TextField
          label="Mobile"
          value={filters.mobile}
          onChange={(event) => onChange("mobile", event.target.value)}
          inputClassName={inputClass}
        />

        <TextField
          label="From date"
          type="date"
          value={filters.from}
          max={filters.to || undefined}
          onChange={(event) => onChange("from", event.target.value)}
          inputClassName={inputClass}
        />
        <TextField
          label="To date"
          type="date"
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => onChange("to", event.target.value)}
          inputClassName={inputClass}
        />
        <TextField
          label="Min amount (₹)"
          inputMode="numeric"
          value={filters.minAmount}
          onChange={(event) => onChange("minAmount", event.target.value.replace(/\D/g, ""))}
          inputClassName={inputClass}
        />
        <TextField
          label="Max amount (₹)"
          inputMode="numeric"
          value={filters.maxAmount}
          onChange={(event) => onChange("maxAmount", event.target.value.replace(/\D/g, ""))}
          inputClassName={inputClass}
        />

        <SelectField
          label="Status"
          value={filters.status}
          options={DONATION_STATUS_FILTER_OPTIONS}
          onChange={(value) => onChange("status", value)}
        />
      </div>

      {hasFilters && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onClear} icon={<X size={14} />}>
            Clear filters
          </Button>
        </div>
      )}
    </section>
  );
}
