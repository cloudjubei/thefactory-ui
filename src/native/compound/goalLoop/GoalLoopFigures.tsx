import { View } from 'react-native'
import type { GoalLoopTile } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopFiguresProps {
  tiles: readonly GoalLoopTile[]
}

function Meter({ label, percent, spent }: { label: string; percent: number; spent: boolean }) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{
        height: 6,
        marginTop: 2,
        marginBottom: 3,
        overflow: 'hidden',
        borderRadius: nativeRadii.round,
        backgroundColor: theme.surface.muted,
      }}
    >
      <View
        style={{
          width: `${percent}%`,
          height: '100%',
          borderRadius: nativeRadii.round,
          backgroundColor: spent ? status.working.bg : theme.accent.primary,
        }}
      />
    </View>
  )
}

function Figure({ tile }: { tile: GoalLoopTile }) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        flex: 1,
        gap: 3,
        borderRadius: nativeRadii[5],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
        paddingHorizontal: nativeSpace[6],
        paddingVertical: nativeSpace[5],
      }}
    >
      <GoalLoopText size={12} tone="secondary">
        {tile.label}
      </GoalLoopText>
      <GoalLoopText
        size={24}
        weight="600"
        style={{ lineHeight: 30, fontVariant: ['tabular-nums'] }}
      >
        {tile.value}
      </GoalLoopText>
      {tile.bar !== undefined ? (
        <Meter
          label={tile.label}
          percent={Math.round(tile.bar * 100)}
          spent={tile.spent === true}
        />
      ) : null}
      <GoalLoopText size={12} tone="secondary">
        {tile.sub}
      </GoalLoopText>
    </View>
  )
}

/** Native peer of web's `GoalLoopFigures`: the loop's four figures, two in a row. */
export default function GoalLoopFigures({ tiles }: GoalLoopFiguresProps) {
  const rows = tiles.flatMap((_, at) => (at % 2 === 0 ? [tiles.slice(at, at + 2)] : []))
  return (
    <View style={{ gap: nativeSpace[4] }}>
      {rows.map((row) => (
        <View key={row[0]?.key} style={{ flexDirection: 'row', gap: nativeSpace[4] }}>
          {row.map((tile) => (
            <Figure key={tile.key} tile={tile} />
          ))}
        </View>
      ))}
    </View>
  )
}
