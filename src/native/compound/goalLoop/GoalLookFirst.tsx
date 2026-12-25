import { GOAL_LOOP_COPY, type GoalLookLine } from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'
import GoalLoopTinted from './GoalLoopTinted'

export interface GoalLookFirstProps {
  title: string
  lines: readonly GoalLookLine[]
}

/** Native peer of web's `GoalLookFirst`: what a person reads before anything else of a change, or that nothing in it is unusual. */
export default function GoalLookFirst({ title, lines }: GoalLookFirstProps) {
  const { theme, status } = useNativeTheme()
  const none = lines.length === 0
  return (
    <GoalLoopTinted
      tint={status.on_hold.bg}
      share={none ? 0 : 0.08}
      border={theme.border.subtle}
      style={{
        gap: 3,
        borderRadius: nativeRadii[3],
        borderLeftWidth: 3,
        borderLeftColor: none ? theme.border.strong : status.on_hold.bg,
        paddingHorizontal: 12,
        paddingVertical: 9,
      }}
    >
      <GoalLoopText weight={none ? '500' : '700'} tone={none ? 'secondary' : 'primary'}>
        {title}
      </GoalLoopText>
      {lines.map(({ text, where, round }, at) => (
        <GoalLoopText key={`${at}-${round}-${where}-${text}`}>
          {text}
          {where ? <GoalLoopText tone="muted"> {where}</GoalLoopText> : null}
          {round !== undefined ? (
            <GoalLoopText tone="muted">
              {' '}
              {GOAL_LOOP_COPY.roundName(round).toLowerCase()}
            </GoalLoopText>
          ) : null}
        </GoalLoopText>
      ))}
    </GoalLoopTinted>
  )
}
