import type { MouseEvent } from 'react'

export type RecordButtonProps = {
  label: string
  /** What it records, for its hover: `Record this screen`, `Record this page`. */
  title: string
  disabled?: boolean
  onClick: (event: MouseEvent<HTMLButtonElement>) => void
}

/** The one red-outlined Record with its dot: Report an issue's, and the in-app browser's. */
export default function RecordButton({ label, title, disabled, onClick }: RecordButtonProps) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-lg border border-(--color-red-600) bg-(--surface-raised) px-2.5 text-[13px] font-semibold text-(--color-red-700) hover:bg-(--color-red-50) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) disabled:opacity-50"
    >
      <span aria-hidden className="block size-2 shrink-0 rounded-full bg-(--color-red-600)" />
      {label}
    </button>
  )
}
