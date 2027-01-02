import { View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalLoopWork } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import CostChip from '../chips/CostChip'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'
import GoalLoopWorkSteps from './GoalLoopWorkSteps'

export interface GoalLoopWorkingNowProps {
  work: GoalLoopWork | undefined
  /** What stands here without any steps to show. */
  quiet: string | undefined
  /** Opens the round's own process; no link without it. */
  onOpenRun?: (runId: string) => void
}

/** Native peer of web's `GoalLoopWorkingNow`: the loop's steps with the one at work open, what the round used, the way to its process, and when it next needs the person. */
export default function GoalLoopWorkingNow({ work, quiet, onOpenRun }: GoalLoopWorkingNowProps) {
  const { theme, status } = useNativeTheme()
  const { title, openProcess } = GOAL_LOOP_COPY.now
  if (!work) {
    return (
      <GoalLoopCard title={title}>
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
      </GoalLoopCard>
    )
  }
  const { runId, cost } = work
  const asks = work.mood === 'asks'
  return (
    <GoalLoopCard
      title={title}
      end={
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          {cost ? <CostChip label={cost} /> : null}
          {runId && onOpenRun ? (
            <GoalLoopLink label={openProcess} onPress={() => onOpenRun(runId)} />
          ) : null}
        </View>
      }
    >
      <View style={{ paddingHorizontal: nativeSpace[8], paddingBottom: nativeSpace[4] }}>
        <GoalLoopText size={14} weight="700">
          {work.title}
          {work.repairs ? (
            <GoalLoopText size={12} tone="muted">
              {`  ${work.repairs}`}
            </GoalLoopText>
          ) : null}
        </GoalLoopText>
        {work.tried ? <GoalLoopText tone="secondary">{work.tried}</GoalLoopText> : null}
        {work.by ? (
          <GoalLoopText size={12} tone="muted">
            {work.by}
          </GoalLoopText>
        ) : null}
      </View>
      <GoalLoopWorkSteps rows={work.rows} />
      {work.you ? (
        <View
          style={{
            flexDirection: 'row',
            gap: nativeSpace[6],
            borderTopWidth: 1,
            borderTopColor: theme.border.subtle,
            paddingHorizontal: nativeSpace[8],
            paddingTop: nativeSpace[5],
            paddingBottom: nativeSpace[6],
          }}
        >
          <GoalLoopText tone="muted">{GOAL_LOOP_COPY.work.you.title}</GoalLoopText>
          <GoalLoopText
            weight={asks ? '600' : '500'}
            style={{ flex: 1, ...(asks ? { color: status.on_hold.softFg } : {}) }}
          >
            {work.you}
          </GoalLoopText>
        </View>
      ) : null}
    </GoalLoopCard>
  )
}
