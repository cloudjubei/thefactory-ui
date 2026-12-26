import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { ChatContext, ProcessManagerCauseMove } from 'thefactory-tools/types'

import type { ProcessStopCauseView } from '../../../headless/utils/processStopCauseTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export type RunStopCauseCardProps = {
  view: ProcessStopCauseView
  /** Inside the "Needs you" card, which draws the frame. */
  embedded?: boolean
  /** A move is on its way: both buttons wait. */
  busy?: boolean
  /** Why the last move was refused. */
  error?: string | null
  /** Take a move; without it the offer only says what it found. */
  onTake?: (move: ProcessManagerCauseMove) => void
  /** Open a chat: the request's, or the owning project's working it. Without it the rows only say so. */
  onOpenChat?: (context: ChatContext) => void
}

function Row({
  opens,
  label,
  onOpenChat,
  children,
}: {
  opens: ChatContext | undefined
  label: string
  onOpenChat: ((context: ChatContext) => void) | undefined
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <Pressable
      accessibilityRole={opens && onOpenChat ? 'button' : undefined}
      accessibilityLabel={label}
      disabled={!opens || !onOpenChat}
      onPress={() => (opens ? onOpenChat?.(opens) : undefined)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: nativeSpace[2],
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[2],
        backgroundColor: pressed ? theme.surface.hover : theme.surface.raised,
        paddingHorizontal: 10,
        paddingVertical: 6,
      })}
    >
      {children}
    </Pressable>
  )
}

/**
 * Native peer of
 * [web's `RunStopCauseCard`](../../../web/compound/process/RunStopCauseCard.tsx).
 * A stop whose cause lies in another project: what the run needs from it and
 * the two moves — fix it here, or ask that project — each with what it does;
 * once one is taken, the run waiting on that request, its row and status, and
 * the chat working it; delivered once the request is.
 */
export default function RunStopCauseCard({
  view,
  embedded = false,
  busy = false,
  error,
  onTake,
  onOpenChat,
}: RunStopCauseCardProps) {
  const { theme, status } = useNativeTheme()
  const variant = view.state === 'delivered' ? status.done : status.on_hold
  const frame = embedded
    ? { marginTop: nativeSpace[2] }
    : {
        marginHorizontal: nativeSpace[3],
        marginTop: nativeSpace[3],
        borderRadius: nativeRadii[4],
        borderWidth: 1,
        borderColor: variant.softBorder,
        backgroundColor: variant.softBg,
        paddingHorizontal: nativeSpace[4],
        paddingVertical: nativeSpace[3],
      }
  if (view.state === 'offer') {
    return (
      <View accessibilityLabel={view.heading} style={[{ gap: 8 }, frame]}>
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {view.heading}
        </Text>
        <Text style={{ fontSize: 13, color: theme.text.primary }}>{view.missing}</Text>
        <Text style={{ fontSize: 11.5, fontFamily: 'monospace', color: theme.text.muted }}>
          {view.evidence}
        </Text>
        {view.moves.map((move, at) => (
          <View key={move.move} style={{ gap: 4, alignItems: 'flex-start' }}>
            <Button
              size="sm"
              variant={at === 0 ? 'primary' : 'secondary'}
              disabled={busy || !onTake}
              onPress={() => onTake?.(move.move)}
            >
              {move.label}
            </Button>
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{move.detail}</Text>
          </View>
        ))}
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.footnote}</Text>
        {error ? (
          <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
            {error}
          </Text>
        ) : null}
      </View>
    )
  }
  return (
    <View
      accessibilityRole="summary"
      accessibilityLiveRegion="polite"
      accessibilityLabel={view.heading}
      style={[{ gap: 8 }, frame]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
        <View
          testID="state-dot"
          style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: variant.softFg }}
        />
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {view.heading}
        </Text>
      </View>
      <Row opens={view.request.opens} label={view.request.title} onOpenChat={onOpenChat}>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: theme.text.primary }}>
          {view.request.title}
        </Text>
        {view.request.status ? (
          <ToneBadge tone={view.request.status.tone} label={view.request.status.label} />
        ) : null}
      </Row>
      {view.chat ? (
        <Row opens={view.chat.opens} label={view.chat.label} onOpenChat={onOpenChat}>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: theme.text.secondary }}>
            {view.chat.label}
          </Text>
          <Text style={{ color: theme.text.muted }}>›</Text>
        </Row>
      ) : null}
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.detail}</Text>
    </View>
  )
}
