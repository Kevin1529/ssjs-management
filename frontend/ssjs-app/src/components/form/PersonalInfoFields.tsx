import type { ProfilePayload } from "@/types/user";
import DateOfBirthField from "./DateOfBirthField";
import EmailField from "./EmailField";
import FullNameField from "./FullNameField";
import TextField from "./TextField";
import GenderField from "./GenderField";

type TextKey = "fullName" | "email" | "dateOfBirth" | "oldMembershipNumber";
type ErrorKey = TextKey | "gender";

interface PersonalInfoFieldsProps {
  values: Pick<
    ProfilePayload,
    "fullName" | "email" | "dateOfBirth" | "gender" | "oldMembershipNumber"
  >;
  /** The old membership number cannot be changed (shown read-only). */
  oldMembershipLocked?: boolean;
  onChange: {
    text: (field: TextKey, value: string) => void;
    gender: (value: ProfilePayload["gender"]) => void;
  };
  /** Visible error per field. */
  errors?: Partial<Record<ErrorKey, string>>;
  onBlurField?: (field: ErrorKey) => void;
}

export default function PersonalInfoFields({
  values,
  onChange,
  oldMembershipLocked = false,
  errors,
  onBlurField,
}: PersonalInfoFieldsProps) {
  const bind = (field: TextKey) => ({
    required: true,
    value: values[field],
    error: errors?.[field],
    onBlur: () => onBlurField?.(field),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange.text(field, e.target.value),
  });

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        {...bind("oldMembershipNumber")}
        label="Old membership number"
        required={!oldMembershipLocked}
        readOnly={oldMembershipLocked}
        className="sm:col-span-2"
        maxLength={30}
        placeholder={oldMembershipLocked ? "Not on record" : "Enter your previous membership number"}
        hint={
          oldMembershipLocked
            ? "This number cannot be changed."
            : "Your membership number from the previous system. It cannot be changed after you submit."
        }
      />
      <FullNameField {...bind("fullName")} />
      <EmailField placeholder="you@example.com" {...bind("email")} />
      <DateOfBirthField {...bind("dateOfBirth")} />
      <GenderField
        required
        value={values.gender}
        onChange={onChange.gender}
        error={errors?.gender}
        onBlur={() => onBlurField?.("gender")}
      />
    </div>
  );
}
