interface CategoryNameProps {
  label: string;
  labelGu?: string;
  className?: string;
}

/** A donation category: English name with the Gujarati name beneath it (when there is one). */
export default function CategoryName({ label, labelGu, className }: CategoryNameProps) {
  return (
    <span className={className}>
      {label}
      {labelGu && (
        <span lang="gu" className="block text-xs font-normal text-gray-500">
          {labelGu}
        </span>
      )}
    </span>
  );
}
