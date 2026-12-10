export function IconVideoCamera({ className }: { className?: string; filled?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="6" width="14" height="12" rx="2" stroke="#3B82F6" strokeWidth="2" />
      <path d="M16 10.5l6-3.5v10l-6-3.5" stroke="#A855F7" strokeWidth="2" />
      <path d="M7.5 9.5v5l4-2.5z" stroke="#F59E0B" strokeWidth="2" />
    </svg>
  )
}
