import { Text, View } from 'react-native'

import {
  PROCESS_MANAGER_TAB_COPY,
  type ProcessManagerBudgetView,
  type ProcessRunManagerView,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import type { UseRunFullAuto } from '../../../headless/hooks/useRunFullAuto'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { formatDateTime } from '../../../headless/utils/time'
import FullAutoCard from '../supervisor/FullAutoCard'
import RunManagerBar from './RunManagerBar'
import { RunManagerChip } from './RunManagerChip'

export type ManagerTabProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** What the run stopped on, while its manager has the stop. */
  headline?: string
  /** Open the run's chat, where the manager works. */
  onOpenChat?: () => void
  /** On a full-auto run: what full auto answered and handed over, with Undo. */
  fullAuto?: UseRunFullAuto
}

/**
 * Native peer of web's `ManagerTab`: the manager its launch froze, what it is
 * doing, what it used of each limit and what its turns cost so far, on a
 * full-auto run what full auto answered with Undo, and the way to its
 * conversation in the run's chat.
 */
export default function ManagerTab({
  view,
  budget,
  headline,
  onOpenChat,
  fullAuto,
}: ManagerTabProps) {
  const { theme, status } = useNativeTheme()
  const heading = {
    fontSize: 10,
    fontWeight: '600' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
    color: theme.text.muted,
  }
  return (
    <View style={{ gap: nativeSpace[3], paddingHorizontal: nativeSpace[3] }}>
      <View
        style={{
          marginTop: nativeSpace[3],
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[2],
        }}
      >
        <RunManagerChip view={view} />
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.detail}</Text>
      </View>
      {view.status ? (
        <RunManagerBar status={view.status} {...(headline ? { headline } : {})} />
      ) : null}
      <View accessibilityLabel={PROCESS_MANAGER_TAB_COPY.limits} style={{ gap: nativeSpace[2] }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={heading}>{PROCESS_MANAGER_TAB_COPY.limits}</Text>
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {PROCESS_MANAGER_TAB_COPY.cost} {budget.cost}
          </Text>
        </View>
        {budget.spent ? (
          <View
            accessibilityRole="alert"
            style={{
              borderRadius: nativeRadii[2],
              borderWidth: 1,
              borderColor: status.on_hold.softBorder,
              backgroundColor: status.on_hold.softBg,
              padding: nativeSpace[2],
            }}
          >
            <Text style={{ fontSize: 12, color: status.on_hold.softFg }}>{budget.spent}</Text>
          </View>
        ) : null}
        {budget.rows.map((row) => (
          <View key={row.key} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>{row.label}</Text>
              <Text
                style={{
                  fontSize: 12,
                  color: row.spent ? status.on_hold.softFg : theme.text.muted,
                }}
              >
                {row.used} / {row.limit}
              </Text>
            </View>
            <View
              accessibilityRole="progressbar"
              accessibilityLabel={row.label}
              accessibilityValue={{ min: 0, max: 100, now: Math.round(row.fraction * 100) }}
              style={{
                height: 6,
                borderRadius: 3,
                overflow: 'hidden',
                backgroundColor: theme.surface.muted,
              }}
            >
              <View
                style={{
                  height: 6,
                  width: `${Math.round(row.fraction * 100)}%`,
                  backgroundColor: row.spent ? status.on_hold.bg : status.done.bg,
                }}
              />
            </View>
          </View>
        ))}
      </View>
      {fullAuto ? (
        <View accessibilityLabel={FULL_AUTO_COPY.heading} style={{ gap: nativeSpace[2] }}>
          <Text style={heading}>{FULL_AUTO_COPY.heading}</Text>
          {fullAuto.error ? (
            <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.fg }}>
              {fullAuto.error}
            </Text>
          ) : null}
          {fullAuto.cards.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme.text.muted }}>{FULL_AUTO_COPY.none}</Text>
          ) : (
            fullAuto.cards.map((card) => (
              <FullAutoCard
                key={card.id}
                card={card}
                at={formatDateTime(new Date(card.at))}
                onUndo={fullAuto.undo}
              />
            ))
          )}
        </View>
      ) : null}
      <View
        accessibilityLabel={PROCESS_MANAGER_TAB_COPY.conversation}
        style={{ gap: nativeSpace[2] }}
      >
        <Text style={heading}>{PROCESS_MANAGER_TAB_COPY.conversation}</Text>
        {onOpenChat ? (
          <Button size="sm" variant="secondary" onPress={onOpenChat}>
            {PROCESS_MANAGER_TAB_COPY.openChat}
          </Button>
        ) : (
          <Text style={{ fontSize: 12, color: theme.text.muted }}>
            {PROCESS_MANAGER_TAB_COPY.noChat}
          </Text>
        )}
      </View>
    </View>
  )
}
