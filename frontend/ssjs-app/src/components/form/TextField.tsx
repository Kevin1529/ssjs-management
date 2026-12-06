import { useId } from "react";
import { cn } from "@/lib/cn";
import FormField, { describedById, INVALID_STYLE } from "./FormField";

const READONLY_STYLE: React.CSSProperties = { background: "#f3f4f6", color: "#4b5563", cursor: "default" };

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  hint?: string;
  /** Validation message shown under the field. */
  error?: string;
  hideLabel?: boolean;
  /** Class for the wrapper (e.g. grid column span). */
  className?: string;
  /** Extra classes merged onto the `<input>` itself. */
  inputClassName?: string;
}

export default function TextField({
  label,
  hint,
  error,
  hideLabel,
  className,
  inputClassName,
  id,
  required,
  readOnly,
  style,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <FormField
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      required={required}
      hideLabel={hideLabel}
      className={className}
    >
      <input
        id={inputId}
        className={cn("input", inputClassName)}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? describedById(inputId) : undefined}
        readOnly={readOnly}
        style={error ? { ...style, ...INVALID_STYLE } : readOnly ? { ...READONLY_STYLE, ...style } : style}
        {...inputProps}
      />
    </FormField>
  );
}
