import type { ReactNode } from 'react'

import { PARK_ANSWERS_COPY } from '../../../headless'

/** The caption over a set of answers laid out pick-up-front. */
export function PickUpFrontHeading({ children }: { children: ReactNode }) {
  return (
    <span className="text-[11px] font-semibold uppercase tracking-wider text-(--text-muted)">
      {children}
    </span>
  )
}

/** The answer in front, shown whole: its name and tag, then what it does and its buttons. */
export function PickUpFrontLead({
  label,
  tag,
  children,
}: {
  label: ReactNode
  tag?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-(--accent-primary)/50 bg-(--surface-raised) px-3.5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[14.5px] font-semibold text-(--text-primary)">{label}</span>
        {tag}
      </div>
      {children}
    </div>
  )
}

/** The other answers, one click away under "Or:". */
export function PickUpFrontOthers({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[12.5px] text-(--text-muted)">{PARK_ANSWERS_COPY.or}</span>
      {children}
    </div>
  )
}

/** The tag on the answer recommended. */
export function PickTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-(--accent-primary)/50 bg-(--accent-soft-bg) px-2 py-px text-[10.5px] font-semibold text-(--accent-primary)">
      {children}
    </span>
  )
}
