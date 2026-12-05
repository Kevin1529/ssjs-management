import type { UserAddress } from "@/types/user";
import PincodeField from "./PincodeField";
import TextField from "./TextField";
import TextAreaField from "./TextAreaField";

interface AddressFieldsProps {
  values: UserAddress;
  onChange: (field: keyof UserAddress, value: string) => void;
  /** Visible error per address field. */
  errors?: Partial<Record<keyof UserAddress, string>>;
  onBlurField?: (field: keyof UserAddress) => void;
}

export default function AddressFields({
  values,
  onChange,
  errors,
  onBlurField,
}: AddressFieldsProps) {
  const bind = (field: keyof UserAddress) => ({
    required: true,
    value: values[field],
    error: errors?.[field],
    onBlur: () => onBlurField?.(field),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(field, event.target.value),
  });

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextAreaField
        label="Address"
        rows={3}
        autoComplete="street-address"
        placeholder="House number, street, area"
        className="sm:col-span-2"
        {...bind("addressLine")}
      />

      <TextField
        label="City"
        autoComplete="address-level2"
        {...bind("city")}
      />
      <TextField
        label="State"
        autoComplete="address-level1"
        {...bind("state")}
      />
      <TextField
        label="Country"
        autoComplete="country-name"
        {...bind("country")}
      />
      <PincodeField {...bind("pincode")} />
    </div>
  );
}
