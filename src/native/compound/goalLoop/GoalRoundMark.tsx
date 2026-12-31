import type { ReactNode } from 'react'
import { GOAL_ROUND_RESULTS, type GoalRoundShown } from '../../../headless'
import { IconCheck, IconClose, IconPause } from '../../icons'
import StatusMarker from '../process/StatusMarker'

export interface GoalRoundMarkProps {
  result: GoalRoundShown
  size?: 'sm' | 'md'
}

const GLYPH: Record<GoalRoundShown, ((color: string) => ReactNode) | undefined> = {
  kept: (color) => <IconCheck size={11} strokeWidth={3.4} color={color} />,
  dropped: (color) => <IconClose size={11} strokeWidth={3.4} color={color} />,
  void: undefined,
  paused: (color) => <IconPause size={11} color={color} filled />,
}

/** Native peer of web's `GoalRoundMark`: a tick for kept, a cross for dropped, an empty outline for void, two bars for paused. */
export default function GoalRoundMark({ result, size = 'md' }: GoalRoundMarkProps) {
  const { label, tone } = GOAL_ROUND_RESULTS[result]
  return (
    <StatusMarker
      shape={result === 'void' ? 'dashed' : 'solid'}
      tone={tone}
      size={size}
      label={label}
      renderGlyph={GLYPH[result]}
    />
  )
}
