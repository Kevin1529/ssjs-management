import { useId } from "react";
import IndiaFlag from "@/components/ui/IndiaFlag";
import { cn } from "@/lib/cn";
import { DEFAULT_COUNTRY_CODE, toNationalDigits } from "@/lib/phone";
import FormField, { describedById, INVALID_STYLE } from "./FormField";

interface MobileNumberFieldProps {
  label?: string;
  /** Full number in international form, e.g. "+919876543210" (or just "+91"). */
  value: string;
  /** Receives the full international value, always starting with +91. */
  onValueChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
}

const PREFIX_STYLE: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  height: 44,
  padding: "0 12px",
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  background: "#f9fafb",
  color: "#374151",
  fontSize: 16,
  fontWeight: 500,
  flexShrink: 0,
  userSelect: "none",
};

/**
 * Indian mobile number: a fixed "🇮🇳 +91" box plus a 10-digit input. The
 * value stays in international form so callers and the API are unchanged.
 */
export default function MobileNumberField({
  label = "Mobile number",
  value,
  onValueChange,
  onBlur,
  error,
  hint = "Enter your 10-digit mobile number.",
  required,
  disabled,
  id,
  className,
}: MobileNumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <div className="flex items-stretch gap-2">
        <div style={PREFIX_STYLE} aria-label="Country code +91, India">
          <IndiaFlag />
          <span>{DEFAULT_COUNTRY_CODE}</span>
        </div>
        <input
          id={inputId}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98765 43210"
          value={toNationalDigits(value)}
          disabled={disabled}
          required={required}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? describedById(inputId) : undefined}
          style={error ? INVALID_STYLE : undefined}
          className={cn("input h-11 min-w-0 flex-1 text-base")}
          onBlur={onBlur}
          onChange={(event) =>
            onValueChange(DEFAULT_COUNTRY_CODE + toNationalDigits(event.target.value))
          }
        />
      </div>
    </FormField>
  );
}
