import { useState, type ReactNode } from 'react'
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native'

import {
  PARK_ANSWERS_COPY,
  PROCESS_MANAGER_FOUND_LABEL,
  PROCESS_MANAGER_TRIED_LABEL,
  useRunManagerAskOnce,
  type ProcessManagerAskOnceLine,
  type ProcessManagerEscalationView,
  type StopFindingView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChat } from '../../icons'
import { Button } from '../../primitives/Button'
import StopFindingCard from '../supervisor/StopFindingCard'

export type RunNeedsYouCardProps = {
  /** The step it stopped at, as chips — a feature's reference, then the step. */
  where: ReactNode
  /** What the card is headed — "Needs you" unless the run waits on someone else. */
  label?: string
  /** On hold for a stop, in review for a decision at a gate. */
  tone: 'on_hold' | 'review'
  /** Open the run's chat to ask the manager about it. */
  onAskManager?: () => void
  /** What was found on the stop first, its full text behind Why; the answers stay with the card's own, below. */
  finding?: StopFindingView
  children: ReactNode
  /** Laid over the card's own style — the sign-off places it flush in its column. */
  style?: StyleProp<ViewStyle>
}

/**
 * Native peer of
 * [web's `RunNeedsYouCard`](../../../web/compound/process/RunNeedsYouCard.tsx).
 * The one thing that needs the person, at the top of the run: where it
 * stopped, what was found on it, what happened, the manager's word on it and
 * the answers to choose from. Everything else on the page sits below it.
 */
export default function RunNeedsYouCard({
  where,
  label = PARK_ANSWERS_COPY.needsYou,
  tone,
  onAskManager,
  finding,
  children,
  style,
}: RunNeedsYouCardProps) {
  const { theme, status } = useNativeTheme()
  const variant = status[tone]
  return (
    <View
      accessibilityLabel={label}
      style={[
        {
          marginHorizontal: nativeSpace[3],
          marginTop: nativeSpace[3],
          gap: 10,
          borderRadius: nativeRadii[4],
          borderWidth: 1,
          borderColor: variant.softBorder,
          backgroundColor: variant.softBg,
          paddingHorizontal: nativeSpace[4],
          paddingVertical: 14,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {where}
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
          {label}
        </Text>
        {onAskManager ? (
          <Button size="sm" variant="ghost" style={{ marginLeft: 'auto' }} onPress={onAskManager}>
            <IconChat size={14} color={theme.text.primary} />
            {PARK_ANSWERS_COPY.askManager}
          </Button>
        ) : null}
      </View>
      {finding ? <StopFindingCard finding={finding} withAnswers={false} /> : null}
      {children}
    </View>
  )
}

/** Asking the manager once, on its line: the link, then that it is asking, then that it answered. */
function AskOnce({ line }: { line: ProcessManagerAskOnceLine }) {
  const { theme } = useNativeTheme()
  if (line.state === 'asking') {
    return (
      <Text style={{ fontSize: 12.5, fontStyle: 'italic', color: theme.text.muted }}>
        {PARK_ANSWERS_COPY.askingOnce}
      </Text>
    )
  }
  if (line.state === 'answered') {
    return (
      <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
        {PARK_ANSWERS_COPY.answeredOnce}
      </Text>
    )
  }
  if (line.state !== 'offered' || !line.ask) return null
  return (
    <Pressable accessibilityRole="button" onPress={line.ask} hitSlop={6}>
      <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
        {PARK_ANSWERS_COPY.askOnce}
      </Text>
    </Pressable>
  )
}

/**
 * The manager's word on a stop in one line — what it recommends, or which limit
 * it used up when it handed the stop over for its budget — with "Why"
 * opening what it found and what it tried. On a stop it handed over for its
 * budget, "Ask it once" runs one turn of it on the stop, its limits
 * unchanged: the line says it is asking from the tap, then that it answered.
 */
export function ManagerLine({ view }: { view: ProcessManagerEscalationView }) {
  const { theme, status } = useNativeTheme()
  const [open, setOpen] = useState(false)
  const askOnce = useRunManagerAskOnce(view.runId, view.parkedAt, view.askOnce)
  const moreTries = view.moreTries
  const triesTone = moreTries?.verdict === 'helps' ? status.done : status.stuck
  return (
    <View
      style={{
        gap: 6,
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        paddingTop: 10,
      }}
    >
      {moreTries ? (
        <View
          style={{
            gap: 2,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: triesTone.softBorder,
            backgroundColor: triesTone.softBg,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: triesTone.softFg }}>
            {PARK_ANSWERS_COPY.moreTries[moreTries.verdict]}
          </Text>
          <Text style={{ fontSize: 13, lineHeight: 18, color: theme.text.primary }}>
            {moreTries.why}
          </Text>
        </View>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          columnGap: 8,
          rowGap: 4,
        }}
      >
        <Text
          style={{
            fontSize: 10.5,
            fontWeight: '600',
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: theme.text.muted,
          }}
        >
          {PARK_ANSWERS_COPY.manager}
        </Text>
        <Text
          style={{
            flexGrow: 1,
            flexShrink: 1,
            fontSize: 13,
            lineHeight: 18,
            color: theme.text.primary,
          }}
        >
          {view.line}
        </Text>
        <AskOnce line={askOnce} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          hitSlop={6}
        >
          <Text style={{ fontSize: 12.5, fontWeight: '500', color: theme.accent.primary }}>
            {open ? PARK_ANSWERS_COPY.hideWhy : PARK_ANSWERS_COPY.why}
          </Text>
        </Pressable>
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.handedOn}</Text>
      </View>
      {askOnce.error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {askOnce.error}
        </Text>
      ) : null}
      {open ? (
        <View
          style={{
            gap: 6,
            borderRadius: nativeRadii[3],
            borderWidth: 1,
            borderColor: theme.border.subtle,
            backgroundColor: theme.surface.base,
            paddingHorizontal: nativeSpace[3],
            paddingVertical: 10,
          }}
        >
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: theme.text.secondary }}>
            <Text style={{ fontWeight: '600', color: theme.text.primary }}>
              {`${PROCESS_MANAGER_FOUND_LABEL}: `}
            </Text>
            {view.found}
          </Text>
          {view.tried.length > 0 ? (
            <View style={{ gap: 2 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.text.primary }}>
                {PROCESS_MANAGER_TRIED_LABEL}
              </Text>
              {view.tried.map((t) => (
                <Text
                  key={t}
                  style={{ fontSize: 12.5, lineHeight: 18, color: theme.text.secondary }}
                >
                  {`• ${t}`}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
