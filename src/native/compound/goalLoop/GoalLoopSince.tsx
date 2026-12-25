import { Pressable, View } from 'react-native'
import type { GoalLoopSinceView } from '../../../headless'
import { nativePalette, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import CostChip from '../chips/CostChip'
import GoalLoopText from './GoalLoopText'
import GoalLoopTinted from './GoalLoopTinted'
import GoalRoundMark from './GoalRoundMark'

export interface GoalLoopSinceProps {
  since: GoalLoopSinceView
  onOpenRound: (n: number) => void
}

/** Native peer of web's `GoalLoopSince`: what changed since the person last looked, round by round. */
export default function GoalLoopSince({ since, onOpenRound }: GoalLoopSinceProps) {
  const { theme } = useNativeTheme()
  return (
    <GoalLoopTinted
      tint={theme.accent.softBg}
      share={0.6}
      border={theme.accent.softBorder}
      style={{ gap: nativeSpace[2], paddingVertical: nativeSpace[7] }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: nativePalette.brand[600],
          }}
        />
        <GoalLoopText accessibilityRole="header" size={14} weight="700">
          {since.title}
        </GoalLoopText>
        <GoalLoopText size={14} tone="muted">
          {since.ago}
        </GoalLoopText>
      </View>
      <GoalLoopText size={14}>
        <GoalLoopText size={14} weight="700">
          {since.number}
        </GoalLoopText>{' '}
        {since.measure}
      </GoalLoopText>
      <GoalLoopText size={14}>
        <GoalLoopText size={14} weight="700">
          {since.rounds}
        </GoalLoopText>
        {since.results ? `: ${since.results}` : null}
      </GoalLoopText>
      <View style={{ alignItems: 'flex-start' }}>
        <CostChip label={since.cost} />
      </View>
      {since.lines.length > 0 ? (
        <View
          style={{
            gap: nativeSpace[2],
            marginTop: nativeSpace[3],
            borderTopWidth: 1,
            borderTopColor: theme.accent.softBorder,
            paddingTop: nativeSpace[4],
          }}
        >
          <View style={{ flexDirection: 'row', gap: nativeSpace[6] }}>
            <GoalLoopText weight="700" style={{ flex: 1 }}>
              {since.name}
            </GoalLoopText>
            <GoalLoopText style={{ fontVariant: ['tabular-nums'] }}>{since.number}</GoalLoopText>
          </View>
          {since.lines.map((round) => (
            <Pressable
              key={round.n}
              accessibilityRole="button"
              onPress={() => onOpenRound(round.n)}
              hitSlop={2}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: nativeSpace[4],
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <GoalRoundMark result={round.result} size="sm" />
              <GoalLoopText style={{ flex: 1 }}>{round.tried}</GoalLoopText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </GoalLoopTinted>
  )
}
