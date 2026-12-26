import type { ReactNode } from 'react'
import Spinner from '../primitives/Spinner'

export type ChoiceRowProps = {
  label: string
  detail?: string
  /** Drawn beside the label, such as the agent's own pick. */
  badge?: ReactNode
  /** What a press does, at the row's end. */
  action: string
  disabled?: boolean
  /** This row's answer is on its way. */
  busy?: boolean
  onPress: () => void
}

/** One answer to a question, sent in one press: an agent's question and a sign-in's alike. */
export default function ChoiceRow({
  label,
  detail,
  badge,
  action,
  disabled,
  busy,
  onPress,
}: ChoiceRowProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-busy={busy || undefined}
      onClick={onPress}
      className="flex w-full items-center gap-2.5 rounded-lg border border-(--border-default) bg-(--surface-raised) px-3 py-2.5 text-left hover:border-(--accent-primary) hover:bg-(--accent-soft-bg) disabled:opacity-60"
    >
      <span className="h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] border-(--border-strong)" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 text-[13px] font-semibold text-(--text-primary) wrap-break-word">
            {label}
          </span>
          {badge}
        </span>
        {detail ? <span className="text-[12px] text-(--text-secondary)">{detail}</span> : null}
      </span>
      {busy ? (
        <Spinner size={16} className="shrink-0 text-(--accent-primary)" />
      ) : (
        <span className="shrink-0 text-[12px] font-semibold text-(--accent-primary)">{action}</span>
      )}
    </button>
  )
}
