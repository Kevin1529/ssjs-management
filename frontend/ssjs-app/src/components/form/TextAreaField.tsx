import { useId } from "react";
import { cn } from "@/lib/cn";
import FormField, { describedById, INVALID_STYLE } from "./FormField";

interface TextAreaFieldProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  label: string;
  error?: string;
  hideLabel?: boolean;
  className?: string;
  textareaClassName?: string;
}

export default function TextAreaField({
  label,
  error,
  hideLabel,
  className,
  textareaClassName,
  id,
  required,
  style,
  ...props
}: TextAreaFieldProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <FormField
      label={label}
      htmlFor={textareaId}
      error={error}
      required={required}
      hideLabel={hideLabel}
      className={className}
    >
      <textarea
        id={textareaId}
        className={cn("input resize-y", textareaClassName)}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? describedById(textareaId) : undefined}
        style={error ? { ...style, ...INVALID_STYLE } : style}
        {...props}
      />
    </FormField>
  );
}
