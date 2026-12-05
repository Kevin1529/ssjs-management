import { OTP_LENGTH, sanitizeOtp } from "@/lib/phone";
import TextField from "./TextField";

interface OtpFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  onBlur?: () => void;
  required?: boolean;
}

export default function OtpField({ value, onChange, error, onBlur, required }: OtpFieldProps) {
  return (
    <TextField
      label="Verification code"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={OTP_LENGTH}
      value={value}
      error={error}
      onBlur={onBlur}
      required={required}
      onChange={(event) => onChange(sanitizeOtp(event.target.value))}
      placeholder="• • • • • •"
      inputClassName="h-11 text-center text-2xl font-semibold tracking-[0.5em] placeholder:text-gray-300"
    />
  );
}
