import EmailField from "@/components/form/EmailField";
import TextAreaField from "@/components/form/TextAreaField";
import TextField from "@/components/form/TextField";
import type { DonationFormErrors, DonationFormValues } from "@/lib/donation-form";

interface Props {
  values: DonationFormValues;
  errors: DonationFormErrors;
  showErrors: boolean;
  onChange: (field: "fullName" | "email" | "mobileNumber" | "address", value: string) => void;
}

export default function DonorDetailsSection({ values, errors, showErrors, onChange }: Props) {
  const error = (key: string) => (showErrors ? errors[key] : undefined);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
          label="Full name (as per PAN card)"
          autoComplete="name"
          value={values.fullName}
          maxLength={100}
          onChange={(event) => onChange("fullName", event.target.value)}
          error={error("fullName")}
          className="sm:col-span-2"
          required
        />

      <EmailField
          label="Email address"
          value={values.email}
          maxLength={254}
          onChange={(event) => onChange("email", event.target.value)}
          error={error("email")}
          hint="Your donation receipt will be sent here."
          required
        />

      <TextField
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="9876543210"
          value={values.mobileNumber}
          onChange={(event) => onChange("mobileNumber", event.target.value)}
          error={error("mobileNumber")}
          required
        />

      <TextAreaField
          label="Address"
          rows={3}
          autoComplete="street-address"
          value={values.address}
          maxLength={300}
          onChange={(event) => onChange("address", event.target.value)}
          error={error("address")}
          className="sm:col-span-2"
          required
        />
    </div>
  );
}
