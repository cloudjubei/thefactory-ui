import type { ReactNode } from 'react'
import type { GoalLoopSinceView } from '../../../headless'
import CostChip from '../chips/CostChip'
import GoalRoundMark from './GoalRoundMark'

export type GoalLoopSinceProps = {
  since: GoalLoopSinceView
  onOpenRound: (n: number) => void
}

function Fact({ children }: { children: ReactNode }) {
  return (
    <span className="border-l border-(--accent-soft-border) pl-3 @max-[521px]:basis-full @max-[521px]:border-0 @max-[521px]:pl-0">
      {children}
    </span>
  )
}

/** What the page opens with: what changed since the person last looked, round by round. */
export default function GoalLoopSince({ since, onOpenRound }: GoalLoopSinceProps) {
  return (
    <section
      aria-label={since.title}
      className="rounded-xl border border-(--accent-soft-border) bg-[color-mix(in_srgb,var(--accent-soft-bg)_60%,var(--surface-raised))] px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px]">
        <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--color-brand-600)" />
        <b className="font-bold">{since.title}</b>
        <span className="text-(--text-muted)">{since.ago}</span>
        <Fact>
          <b className="font-bold">{since.number}</b> {since.measure}
        </Fact>
        <Fact>
          <b className="font-bold">{since.rounds}</b>
          {since.results ? `: ${since.results}` : null}
        </Fact>
        <CostChip label={since.cost} />
      </div>
      {since.lines.length > 0 ? (
        <div className="mt-2.5 grid grid-cols-[150px_90px_minmax(0,1fr)] items-start gap-x-3 gap-y-1 border-t border-(--accent-soft-border) py-2 @max-[521px]:grid-cols-[minmax(0,1fr)_auto]">
          <b className="pt-px font-bold">{since.name}</b>
          <span className="pt-px tabular-nums">{since.number}</span>
          <span className="flex flex-col gap-[5px] @max-[521px]:col-span-full">
            {since.lines.map((round) => (
              <button
                key={round.n}
                type="button"
                onClick={() => onOpenRound(round.n)}
                className="group flex items-center gap-2 text-left"
              >
                <GoalRoundMark result={round.result} size="sm" />
                <span className="group-hover:underline">{round.tried}</span>
              </button>
            ))}
          </span>
        </div>
      ) : null}
    </section>
  )
}
