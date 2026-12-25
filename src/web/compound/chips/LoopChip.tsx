import { GOAL_LOOP_COPY } from '../../../headless'
import { IconLoop } from '../../icons'
import { CHIP_PILL_NEUTRAL } from './pillStyles'

export type LoopChipProps = {
  /** Opens the loop the run is a round of; the chip is a mark only without it. */
  onOpen?: () => void
}

/** Marks a run as one round of its project's goal loop. */
export default function LoopChip({ onOpen }: LoopChipProps) {
  const className = `${CHIP_PILL_NEUTRAL} shrink-0 border-(--accent-soft-border)! text-(--accent-soft-fg)!`
  const face = (
    <>
      <IconLoop className="size-[11px]" />
      {GOAL_LOOP_COPY.chip}
    </>
  )
  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      title={GOAL_LOOP_COPY.back}
      className={`${className} hover:bg-(--surface-hover)!`}
    >
      {face}
    </button>
  ) : (
    <span className={className}>{face}</span>
  )
}
