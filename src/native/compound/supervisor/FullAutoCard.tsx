import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import type { FullAutoCardView, FullAutoCheckView } from '../../../headless/utils/fullAutoCardTypes'
import { palette } from '../../../tokens/colors'
import { nativeAlpha } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconCheck, IconRevert, IconRobot, IconWarningTriangle } from '../../icons'

export type FullAutoCardProps = {
  card: FullAutoCardView
  /** When it happened, as the host formats it. */
  at: string
  /** Undo the answer; without it no Undo shows. */
  onUndo?: (actionId: string) => void
  /** Open the run it is about. */
  onOpenRun?: (runId: string) => void
}

function checkTitle(check: FullAutoCheckView): string {
  const how = check.fired ? FULL_AUTO_COPY.firedWord : FULL_AUTO_COPY.clear
  const judged = check.judged ? ` · ${FULL_AUTO_COPY.judged}` : ''
  return `${check.label}: ${how} (${check.rule})${judged}`
}

/** Native peer of the web `FullAutoChecks`: the six checks as one row, a fired one named with what it read. */
export function FullAutoChecks({ checks }: { checks: readonly FullAutoCheckView[] }) {
  const { theme, status } = useNativeTheme()
  return (
    <View style={{ gap: 4 }}>
      <View
        accessibilityLabel={FULL_AUTO_COPY.checks}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}
      >
        {checks.map((check) => {
          const fg = check.fired ? status.on_hold.softFg : theme.text.secondary
          return (
            <View
              key={check.trigger}
              accessibilityLabel={checkTitle(check)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                height: 20,
                paddingHorizontal: 6,
                borderRadius: 6,
                borderWidth: 1,
                borderStyle: check.judged ? 'dashed' : 'solid',
                backgroundColor: check.fired ? status.on_hold.softBg : theme.surface.raised,
                borderColor: check.fired ? status.on_hold.softBorder : theme.border.subtle,
              }}
            >
              {check.fired ? (
                <IconWarningTriangle size={12} color={fg} />
              ) : (
                <IconCheck size={12} color={fg} />
              )}
              <Text style={{ fontSize: 11, fontWeight: '600', color: fg }}>
                {check.fired ? check.label : check.tag}
              </Text>
            </View>
          )
        })}
      </View>
      {checks
        .filter((c) => c.fired)
        .flatMap((c) => c.evidence)
        .map((line) => (
          <Text
            key={line}
            style={{ fontSize: 11.5, fontFamily: 'monospace', color: theme.text.secondary }}
          >
            {line}
          </Text>
        ))}
    </View>
  )
}

/** Native peer of the web `FullAutoCard`: what full auto chose or the trigger it handed over on, why, its checks, what it read and Undo. */
export default function FullAutoCard({ card, at, onUndo, onOpenRun }: FullAutoCardProps) {
  const { theme, status } = useNativeTheme()
  const [showRead, setShowRead] = useState(false)
  const escalated = card.kind === 'escalated'
  const runId = card.runId ?? card.rootRunId
  const teal = palette.teal[500]
  const pill = escalated
    ? { bg: status.on_hold.softBg, fg: status.on_hold.softFg, border: status.on_hold.softBorder }
    : { bg: nativeAlpha(teal, 0.12), fg: palette.teal[600], border: nativeAlpha(teal, 0.45) }
  const caption = {
    fontSize: 11,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
    color: theme.text.secondary,
  }
  return (
    <View
      accessibilityLabel={`${escalated ? FULL_AUTO_COPY.escalated : FULL_AUTO_COPY.answered}: ${card.headline}`}
      style={{
        gap: 8,
        borderWidth: 1,
        borderRadius: 10,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            borderWidth: 1,
            borderRadius: 999,
            paddingHorizontal: 8,
            backgroundColor: pill.bg,
            borderColor: pill.border,
          }}
        >
          {escalated ? (
            <IconWarningTriangle size={12} color={pill.fg} />
          ) : (
            <IconRobot size={12} color={pill.fg} />
          )}
          <Text style={{ fontSize: 11, fontWeight: '600', lineHeight: 18, color: pill.fg }}>
            {escalated ? FULL_AUTO_COPY.escalated : FULL_AUTO_COPY.answered}
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{card.stop}</Text>
        <Text
          style={{
            flexShrink: 1,
            fontSize: 13,
            fontWeight: '600',
            color: theme.text.primary,
            textDecorationLine: card.undo === 'undone' ? 'line-through' : 'none',
            opacity: card.undo === 'undone' ? 0.7 : 1,
          }}
        >
          {card.headline}
        </Text>
        {runId && onOpenRun ? (
          <Pressable accessibilityRole="link" hitSlop={8} onPress={() => onOpenRun(runId)}>
            <Text style={{ fontSize: 12, color: theme.accent.primary }}>{at}</Text>
          </Pressable>
        ) : (
          <Text style={{ fontSize: 12, color: theme.text.muted }}>{at}</Text>
        )}
      </View>
      <Text style={{ fontSize: 12.5, lineHeight: 18, color: theme.text.primary }}>{card.why}</Text>
      <FullAutoChecks checks={card.checks} />
      {card.evidence.length > 0 ? (
        <View style={{ gap: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showRead }}
            hitSlop={6}
            onPress={() => setShowRead((s) => !s)}
            style={{ alignSelf: 'flex-start' }}
          >
            <Text style={caption}>
              {FULL_AUTO_COPY.read} ({card.evidence.length})
            </Text>
          </Pressable>
          {showRead
            ? card.evidence.map((line) => (
                <Text
                  key={line}
                  style={{ fontSize: 11.5, fontFamily: 'monospace', color: theme.text.secondary }}
                >
                  {line}
                </Text>
              ))
            : null}
        </View>
      ) : null}
      {card.filed.length > 0 ? (
        <View style={{ gap: 2 }}>
          <Text style={caption}>{FULL_AUTO_COPY.filed}</Text>
          {card.filed.map((line) => (
            <Text key={line} style={{ fontSize: 12, color: theme.text.secondary }}>
              {line}
            </Text>
          ))}
        </View>
      ) : null}
      {card.undo === 'available' && onUndo ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={FULL_AUTO_COPY.undo}
          onPress={() => onUndo(card.id)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: 6,
            height: 30,
            paddingHorizontal: 10,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: theme.border.default,
            backgroundColor: theme.surface.base,
          }}
        >
          <IconRevert size={14} color={theme.text.primary} />
          <Text style={{ fontSize: 12.5, color: theme.text.primary }}>{FULL_AUTO_COPY.undo}</Text>
        </Pressable>
      ) : null}
      {card.undo === 'undone' ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          <Text style={{ fontWeight: '600', color: theme.text.primary }}>
            {FULL_AUTO_COPY.undone}
          </Text>
          {` · ${FULL_AUTO_COPY.undoneDetail}`}
        </Text>
      ) : null}
    </View>
  )
}
