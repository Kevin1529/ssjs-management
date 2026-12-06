import type { ProfilePayload } from "@/types/user";
import DateOfBirthField from "./DateOfBirthField";
import EmailField from "./EmailField";
import FullNameField from "./FullNameField";
import GenderField from "./GenderField";

type TextKey = "fullName" | "email" | "dateOfBirth";
type ErrorKey = TextKey | "gender";

interface PersonalInfoFieldsProps {
  values: Pick<ProfilePayload, "fullName" | "email" | "dateOfBirth" | "gender">;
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
