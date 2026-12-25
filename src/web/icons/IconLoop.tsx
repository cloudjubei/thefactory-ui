export function IconLoop({ className }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4.5 10.5A8 8 0 0 1 18.5 7.2" stroke="#0073ea" />
      <path d="M19 3.5v4.2h-4.2" stroke="#22D3EE" />
      <path d="M19.5 13.5A8 8 0 0 1 5.5 16.8" stroke="#A855F7" />
      <path d="M5 20.5v-4.2h4.2" stroke="#F59E0B" />
      <circle cx="12" cy="12" r="2" fill="#10B981" />
    </svg>
  )
}
