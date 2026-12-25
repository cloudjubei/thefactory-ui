import type { ReactNode } from 'react'
import { View } from 'react-native'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import GoalLoopText from './GoalLoopText'

export interface GoalLoopCardProps {
  title: string
  /** The muted line beside the title. */
  meta?: string
  /** What stands at the right end of the title's row. */
  end?: ReactNode
  children: ReactNode
}

/** Native peer of web's `GoalLoopCard`: its title, a word about it, and what it holds. */
export default function GoalLoopCard({ title, meta, end, children }: GoalLoopCardProps) {
  const { theme } = useNativeTheme()
  return (
    <View
      style={{
        overflow: 'hidden',
        borderRadius: nativeRadii[5],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: nativeSpace[5],
          rowGap: nativeSpace[1],
          paddingHorizontal: nativeSpace[8],
          paddingTop: nativeSpace[6],
          paddingBottom: nativeSpace[4],
        }}
      >
        <GoalLoopText accessibilityRole="header" size={14} weight="600">
          {title}
        </GoalLoopText>
        {meta ? (
          <GoalLoopText size={12.5} tone="muted">
            {meta}
          </GoalLoopText>
        ) : null}
        {end ? <View style={{ marginLeft: 'auto' }}>{end}</View> : null}
      </View>
      {children}
    </View>
  )
}
