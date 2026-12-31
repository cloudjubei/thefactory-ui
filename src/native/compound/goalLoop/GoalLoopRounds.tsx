import { Fragment } from 'react'
import { Pressable, View } from 'react-native'
import { GOAL_LOOP_COPY, type GoalRoundRow, type UseGoalLoop } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'
import CostChip from '../chips/CostChip'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopLink from './GoalLoopLink'
import GoalLoopText from './GoalLoopText'
import GoalRoundMark from './GoalRoundMark'

export interface GoalLoopRoundsProps {
  rounds: UseGoalLoop['rounds']
  onOpenRound: (n: number) => void
}

const WORDS = GOAL_LOOP_COPY.rounds

function RoundRow({ row, onOpen }: { row: GoalRoundRow; onOpen: () => void }) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[5],
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        paddingHorizontal: nativeSpace[8],
        paddingVertical: nativeSpace[4],
        backgroundColor: pressed ? theme.surface.muted : 'transparent',
      })}
    >
      <GoalRoundMark result={row.result} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <GoalLoopText weight="600">{row.tried}</GoalLoopText>
        <GoalLoopText size={12} tone="secondary">
          {row.line}
        </GoalLoopText>
      </View>
      <CostChip label={row.cost} />
    </Pressable>
  )
}

/** Native peer of web's `GoalLoopRounds`: every round that ended and the one that stands still, newest first, with the person's last look between the rows it parts. */
export default function GoalLoopRounds({ rounds, onOpenRound }: GoalLoopRoundsProps) {
  const { theme } = useNativeTheme()
  return (
    <GoalLoopCard
      title={WORDS.title}
      meta={rounds.meta}
      end={
        <SegmentedControl
          size="sm"
          ariaLabel={WORDS.title}
          options={[
            { value: 'all', label: WORDS.all },
            { value: 'kept', label: WORDS.kept },
          ]}
          value={rounds.only}
          onChange={(only) => rounds.setOnly(only === 'kept' ? 'kept' : 'all')}
        />
      }
    >
      {rounds.empty ? (
        <GoalLoopText
          tone="secondary"
          style={{
            paddingHorizontal: nativeSpace[8],
            paddingTop: nativeSpace[1],
            paddingBottom: nativeSpace[8],
          }}
        >
          {rounds.empty}
        </GoalLoopText>
      ) : null}
      {rounds.rows.map((row) => (
        <Fragment key={row.n}>
          {row.lookAbove && rounds.lookLine ? (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: theme.accent.primary,
                paddingHorizontal: nativeSpace[8],
                paddingVertical: 3,
              }}
            >
              <GoalLoopText size={11.5} weight="600" style={{ color: theme.accent.softFg }}>
                {rounds.lookLine}
              </GoalLoopText>
            </View>
          ) : null}
          <RoundRow row={row} onOpen={() => onOpenRound(row.n)} />
        </Fragment>
      ))}
      {rounds.more ? (
        <View style={{ paddingHorizontal: nativeSpace[8], paddingVertical: nativeSpace[5] }}>
          <GoalLoopLink label={rounds.more} onPress={rounds.toggleAll} />
        </View>
      ) : null}
    </GoalLoopCard>
  )
}
