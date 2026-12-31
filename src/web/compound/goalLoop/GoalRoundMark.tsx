import type { ReactNode } from 'react'
import { GOAL_ROUND_RESULTS, type GoalRoundShown } from '../../../headless'
import { IconCheck, IconClose, IconPause } from '../../icons'
import StatusMarker from '../process/StatusMarker'

export type GoalRoundMarkProps = {
  result: GoalRoundShown
  size?: 'sm' | 'md'
}

const GLYPH_CLASS = 'size-[11px] [stroke-width:3.4]'

const GLYPH: Record<GoalRoundShown, ReactNode> = {
  kept: <IconCheck className={GLYPH_CLASS} />,
  dropped: <IconClose className={GLYPH_CLASS} />,
  void: null,
  paused: <IconPause className="size-[11px] fill-current stroke-none" />,
}

/** How a round stands, as a mark: a tick for kept, a cross for dropped, an empty outline for void, two bars for paused. */
export default function GoalRoundMark({ result, size = 'md' }: GoalRoundMarkProps) {
  const { label, tone } = GOAL_ROUND_RESULTS[result]
  return (
    <StatusMarker
      shape={result === 'void' ? 'dashed' : 'solid'}
      tone={tone}
      size={size}
      title={label}
    >
      {GLYPH[result]}
    </StatusMarker>
  )
}
