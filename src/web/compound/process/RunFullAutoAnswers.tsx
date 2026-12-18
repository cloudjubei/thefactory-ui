import type { UseRunFullAuto } from '../../../headless/hooks/useRunFullAuto'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { formatDateTime } from '../../../headless/utils/time'
import FullAutoCard from '../supervisor/FullAutoCard'

export type RunFullAutoAnswersProps = {
  fullAuto: UseRunFullAuto
}

/**
 * On a run launched on full auto, on its page: what full auto answered and
 * handed over, newest first, each answer with Undo, and why an undo was
 * refused. Native peer: `native/compound/process/RunFullAutoAnswers`.
 */
export default function RunFullAutoAnswers({ fullAuto }: RunFullAutoAnswersProps) {
  return (
    <section aria-label={FULL_AUTO_COPY.heading} className="mx-3 mt-3 flex flex-col gap-2">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
        {FULL_AUTO_COPY.heading}
      </span>
      {fullAuto.error ? (
        <div role="alert" className="text-[12px] text-(--status-stuck-soft-fg)">
          {fullAuto.error}
        </div>
      ) : null}
      {fullAuto.cards.length === 0 ? (
        <span className="text-[12px] text-(--text-muted)">{FULL_AUTO_COPY.none}</span>
      ) : (
        fullAuto.cards.map((card) => (
          <FullAutoCard
            key={card.id}
            card={card}
            at={formatDateTime(new Date(card.at))}
            onUndo={fullAuto.undo}
          />
        ))
      )}
    </section>
  )
}
