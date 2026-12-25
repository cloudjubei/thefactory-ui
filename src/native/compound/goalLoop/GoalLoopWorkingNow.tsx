import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalLoopLiveView } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import StatusMarker from '../process/StatusMarker'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopWorkingNowProps {
  live: GoalLoopLiveView | undefined
  /** What stands here without a round at work. */
  quiet: string | undefined
  /** Opens the round's own process; no link without it. */
  onOpenRun?: (runId: string) => void
}

/** Native peer of web's `GoalLoopWorkingNow`: what the round tries, its step, its time and cost, and the way to its process. */
export default function GoalLoopWorkingNow({ live, quiet, onOpenRun }: GoalLoopWorkingNowProps) {
  const { theme, status } = useNativeTheme()
  const { title, openProcess } = GOAL_LOOP_COPY.now
  return (
    <GoalLoopCard title={title}>
      {live ? (
        <View
          style={{
            flexDirection: 'row',
            gap: nativeSpace[5],
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            paddingHorizontal: nativeSpace[8],
            paddingTop: nativeSpace[5],
            paddingBottom: nativeSpace[6],
          }}
        >
          <StatusMarker shape="ring" tone="running" spin />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <GoalLoopText weight="700">{live.title}</GoalLoopText>
            {live.tried ? <GoalLoopText>{live.tried}</GoalLoopText> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <GoalLoopText weight="500" style={{ color: status.running.softFg }}>
                {live.step}
              </GoalLoopText>
              <DurationChip label={live.duration} />
              <CostChip label={live.cost} />
            </View>
            {onOpenRun ? (
              <GoalLoopLink label={openProcess} onPress={() => onOpenRun(live.runId)} />
            ) : null}
          </View>
        </View>
      ) : (
        <GoalLoopText
          tone="secondary"
          style={{
            paddingHorizontal: nativeSpace[8],
            paddingTop: nativeSpace[1],
            paddingBottom: nativeSpace[8],
          }}
        >
          {quiet}
        </GoalLoopText>
      )}
    </GoalLoopCard>
  )
}
