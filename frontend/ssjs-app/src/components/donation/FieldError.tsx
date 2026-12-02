import { cn } from "@/lib/cn";

interface FieldProps {
  error?: string;
  className?: string;
  children: React.ReactNode;
}

/** Wraps a form control and shows its validation message directly beneath it. */
export function Field({ error, className, children }: FieldProps) {
  return (
    <div className={className}>
      {children}
      {error && (
        <p role="alert" className={cn("mt-2 text-xs text-red-600")}>
          {error}
        </p>
      )}
    </div>
  );
}
