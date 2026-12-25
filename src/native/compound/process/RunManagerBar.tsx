import { Text, View } from 'react-native'

import {
  PARK_ANSWERS_COPY,
  PROCESS_MANAGER_OPEN_CHAT_LABEL,
  stripRunSlotWaitParenthetical,
  type ProcessManagerWaitRowView,
  type ProcessRunManagerView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import RunManagerWaits from './RunManagerWaits'

export type RunManagerBarProps = {
  status: NonNullable<ProcessRunManagerView['status']>
  /** What the run stopped on. A slot-wait count and place are left off. */
  headline?: string
  /** Open the run's chat, where the manager works — offered while it waits on a card there. */
  onOpenChat?: () => void
  /** What it holds the stop on, shown while it holds it. */
  waits?: readonly ProcessManagerWaitRowView[]
}

/**
 * Native peer of
 * [web's `RunManagerBar`](../../../web/compound/process/RunManagerBar.tsx).
 * The slim line at the top of a run while its manager has the stop: looking
 * into it, holding it until something is done — with what it waits on
 * (`RunManagerWaits`) — or waiting on a card it raised. Nothing is asked of
 * the person until the manager hands the stop over with its answers.
 */
export default function RunManagerBar({
  status: managerStatus,
  headline,
  onOpenChat,
  waits,
}: RunManagerBarProps) {
  const { theme, status } = useNativeTheme()
  const waiting = managerStatus.state === 'waiting'
  const variant = waiting ? status.on_hold : status.working
  const shown = headline ? stripRunSlotWaitParenthetical(headline) : undefined
  return (
    <View
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      style={{
        marginHorizontal: nativeSpace[3],
        marginTop: nativeSpace[3],
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: nativeSpace[3],
        rowGap: 6,
        borderRadius: nativeRadii[4],
        borderWidth: 1,
        borderColor: variant.softBorder,
        backgroundColor: variant.softBg,
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[3],
      }}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: variant.softFg }} />
      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
        {shown ? (
          <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }}>
            {shown}
          </Text>
        ) : null}
        <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{managerStatus.text}</Text>
        {managerStatus.state === 'looking' ? (
          <Text style={{ fontSize: 12, color: theme.text.muted }}>
            {PARK_ANSWERS_COPY.answersComing}
          </Text>
        ) : null}
        {managerStatus.state === 'holding' && waits && waits.length > 0 ? (
          <View style={{ marginTop: 6 }}>
            <RunManagerWaits waits={waits} />
          </View>
        ) : null}
      </View>
      {waiting && onOpenChat ? (
        <Button size="sm" variant="secondary" onPress={onOpenChat}>
          {PROCESS_MANAGER_OPEN_CHAT_LABEL}
        </Button>
      ) : null}
    </View>
  )
}
