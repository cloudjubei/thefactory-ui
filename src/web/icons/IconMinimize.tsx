export function IconMinimize({ className }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polyline points="9 3 9 9 3 9" />
      <polyline points="15 3 15 9 21 9" />
      <polyline points="15 21 15 15 21 15" />
      <polyline points="9 21 9 15 3 15" />
    </svg>
  )
}
