import { cn } from "@/lib/cn";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  /** Validation message; replaces the hint while present. */
  error?: string;
  /** Shows a red asterisk after the label. */
  required?: boolean;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Id of the message element, for `aria-describedby` on the control. */
export const describedById = (htmlFor: string) => `${htmlFor}-desc`;

/** Inline so the red state shows even when generated CSS is stale. */
export const INVALID_STYLE: React.CSSProperties = { borderColor: "#dc2626" };

/** Label + control + hint/error wrapper used by every field. */
export default function FormField({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  hideLabel = false,
  className,
  children,
}: FormFieldProps) {
  const descId = describedById(htmlFor);

  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className={cn(
          hideLabel ? "sr-only" : "mb-2 block text-sm font-medium text-ink",
        )}
      >
        {label}
        {required && (
          <span aria-hidden="true" style={{ color: "#dc2626" }}>
            {" *"}
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={descId} role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={descId} className="mt-2 text-xs text-gray-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
