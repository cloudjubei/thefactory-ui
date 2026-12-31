import { Pressable, View } from 'react-native'
import {
  GOAL_LOOP_COPY,
  type GoalAgentLineEntry,
  type GoalAgentsLine as GoalAgentsLineView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconPause } from '../../icons'
import Spinner from '../../primitives/Spinner'
import ToneBadge from '../chips/ToneBadge'
import GoalLoopText from './GoalLoopText'

export interface GoalAgentsLineProps {
  line: GoalAgentsLineView
  /** Opens the list over the page. */
  onOpen: () => void
}

const SIZE = 12.5

function Entry({ entry: { n, name, standing, note } }: { entry: GoalAgentLineEntry }) {
  const { theme, status } = useNativeTheme()
  const isNow = standing === 'now'
  const words = isNow ? { color: status.running.softFg } : undefined
  return (
    <View
      style={{
        flexDirection: 'row',
        flexShrink: 1,
        alignItems: 'center',
        gap: 5,
        minHeight: 22,
        ...(isNow
          ? {
              borderRadius: nativeRadii.round,
              backgroundColor: status.running.softBg,
              paddingHorizontal: 9,
            }
          : {}),
      }}
    >
      {n === undefined ? null : (
        <GoalLoopText size={SIZE} tone="muted" weight={isNow ? '600' : '400'} style={words}>
          {n}
        </GoalLoopText>
      )}
      {isNow ? (
        <Spinner size={9} color={status.running.softFg} />
      ) : standing === 'away' || standing === 'used-up' ? (
        <IconPause size={10} color={theme.text.secondary} filled />
      ) : null}
      <GoalLoopText numberOfLines={1} size={SIZE} weight={isNow ? '600' : '500'} style={words}>
        {name}
      </GoalLoopText>
      {note ? (
        <GoalLoopText
          numberOfLines={1}
          size={SIZE}
          tone="secondary"
          style={[{ flexShrink: 1 }, words]}
        >
          {note}
        </GoalLoopText>
      ) : null}
    </View>
  )
}

/** Native peer of web's `GoalAgentsLine` on a small screen: the agent at work, how many others there are, and the way to the list. */
export default function GoalAgentsLine({ line, onOpen }: GoalAgentsLineProps) {
  const { theme } = useNativeTheme()
  const lead = line.agents[line.lead]
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => ({
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 9,
        rowGap: 5,
        minHeight: 40,
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        backgroundColor: pressed ? theme.surface.hover : 'transparent',
        paddingHorizontal: nativeSpace[6],
        paddingVertical: nativeSpace[4],
      })}
    >
      <GoalLoopText
        size={11}
        tone="muted"
        weight="500"
        style={{ letterSpacing: 0.55, textTransform: 'uppercase' }}
      >
        {line.label}
      </GoalLoopText>
      {lead ? <Entry entry={lead} /> : null}
      {line.others ? (
        <GoalLoopText size={SIZE} tone="secondary">
          {line.others}
        </GoalLoopText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: nativeSpace[5],
          marginLeft: 'auto',
        }}
      >
        {line.unsaved ? <ToneBadge tone="working" label={line.unsaved} /> : null}
        <GoalLoopText size={SIZE} weight="500" style={{ color: theme.accent.primary }}>
          {GOAL_LOOP_COPY.agents.change}
        </GoalLoopText>
      </View>
    </Pressable>
  )
}
