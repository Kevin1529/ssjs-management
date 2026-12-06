/** Inline SVG so the flag renders on every OS (Windows has no flag emoji). */
export default function IndiaFlag({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      width="24"
      height="16"
      role="img"
      aria-label="India"
      className={className}
      style={{ borderRadius: 2, boxShadow: "0 0 0 1px rgba(0,0,0,0.12)" }}
    >
      <rect width="24" height="16" fill="#fff" />
      <rect width="24" height="5.34" fill="#FF9933" />
      <rect y="10.66" width="24" height="5.34" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="12" cy="8" r="0.5" fill="#000080" />
    </svg>
  );
}
