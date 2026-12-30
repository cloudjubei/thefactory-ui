import { View } from 'react-native'
import type { GoalLoopTile } from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopMeter from './GoalLoopMeter'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopFiguresProps {
  tiles: readonly GoalLoopTile[]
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
      {tile.bar === undefined ? null : (
        <GoalLoopMeter
          label={tile.label}
          share={tile.bar}
          tone={tile.spent ? 'working' : 'accent'}
          style={{ marginTop: 2, marginBottom: 3 }}
        />
      )}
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
