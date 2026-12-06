import { useId } from "react";
import FormField, { describedById, INVALID_STYLE } from "./FormField";

interface SelectFieldProps<T extends string> {
  label: string;
  value: T | "";
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
  required?: boolean;
  error?: string;
  /** Adds an empty first option with this text, e.g. "Select gender". */
  placeholder?: string;
  onBlur?: () => void;
}

export default function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  required,
  error,
  placeholder,
  onBlur,
}: SelectFieldProps<T>) {
  const id = useId();

  return (
    <FormField label={label} htmlFor={id} className={className} required={required} error={error}>
      <select
        id={id}
        value={value}
        required={required}
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value as T)}
        className="input"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? describedById(id) : undefined}
        style={error ? INVALID_STYLE : undefined}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  );
}
