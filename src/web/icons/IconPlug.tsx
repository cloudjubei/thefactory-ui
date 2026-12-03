export function IconPlug({ className }: { className?: string; filled?: boolean }) {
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
      <path d="M9 3v4M15 3v4" stroke="#F59E0B" strokeWidth="2" />
      <path d="M7 7h10v3a5 5 0 0 1-10 0V7z" stroke="#3B82F6" strokeWidth="2" />
      <path d="M12 15v6" stroke="#A855F7" strokeWidth="2" />
    </svg>
  )
}
