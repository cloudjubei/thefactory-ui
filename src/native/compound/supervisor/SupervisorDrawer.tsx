import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import type { UseSupervisor } from '../../../headless/hooks/useSupervisor'
import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import { supervisorDrawerTabs, supervisorSlotMeter } from '../../../headless/utils/supervisorDrawer'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import type { SupervisorDrawerTab } from '../../../headless/utils/supervisorDrawerTypes'
import { supervisorFallbackSlot } from '../../../headless/utils/supervisorPanel'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type {
  SupervisorAnswerView,
  SupervisorAskView,
  SupervisorPanelView,
} from '../../../headless/utils/supervisorPanelTypes'
import { formatDateTime } from '../../../headless/utils/time'
import type { WorkQueueRowView } from '../../../headless/utils/workQueueTypes'
import { palette } from '../../../tokens/colors'
import { nativeAlpha } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChat, IconChevronDown, IconShieldCheck } from '../../icons'
import { Switch } from '../../primitives/Switch'
import { ManagerOutcomeCardView, type ManagerCardLinks } from '../chat/ManagerCards'
import FullAutoCard from './FullAutoCard'
import SupervisorAskCard from './SupervisorAskCard'
import SupervisorQueueList from './SupervisorQueueList'
import { SUPERVISOR_SHEET_SCROLL_MARGIN } from './supervisorSheetConstants'

export type SupervisorDrawerProps = {
  supervisor: Pick<UseSupervisor, 'view' | 'error' | 'setEnabled' | 'setFallbackModel'> &
    Partial<Pick<UseSupervisor, 'undo'>>
  queue: Pick<
    UseWorkQueue,
    'view' | 'candidates' | 'error' | 'moveUp' | 'moveDown' | 'remove' | 'add'
  >
  /** The project's or group's name, or the Overseer's, under the title. */
  scopeName: string
  onClose: () => void
  /** The tab it opens on, Asks when absent; a new one moves it there. */
  initialTab?: SupervisorDrawerTab
  /** The queue entry to outline, as a row's queue chip opens it. */
  highlightKey?: string
  onOpenRun?: (runId: string, scope: WorkScope) => void
  onOpenChat?: () => void
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  onOpenWork?: (row: WorkQueueRowView) => void
  links?: ManagerCardLinks
  /** The host's launch model chip, for the Overseer's fallback model; without it the fallback only shows. */
  renderFallbackChip?: (slot: LaunchModelChipSlot) => ReactNode
}

function Fallback({
  view,
  supervisor,
  renderChip,
}: {
  view: SupervisorPanelView
  supervisor: SupervisorDrawerProps['supervisor']
  renderChip: SupervisorDrawerProps['renderFallbackChip'] | undefined
}) {
  const { theme } = useNativeTheme()
  const fallback = view.fallback
  if (!fallback) return null
  return (
    <View style={{ gap: 4 }}>
      {renderChip ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>
            {SUPERVISOR_PANEL_COPY.fallbackLabel}
          </Text>
          {renderChip(supervisorFallbackSlot(fallback, supervisor.setFallbackModel))}
          {fallback.model ? (
            <Pressable
              accessibilityLabel={SUPERVISOR_PANEL_COPY.clearFallbackLabel}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => supervisor.setFallbackModel(null)}
              style={{
                borderWidth: 1,
                borderColor: theme.border.default,
                borderRadius: 6,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <Text style={{ fontSize: 12, color: theme.text.primary }}>
                {SUPERVISOR_PANEL_COPY.clearFallback}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {view.fallbackLine ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.fallbackLine}</Text>
      ) : null}
      {view.fallbackUses ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{view.fallbackUses}</Text>
      ) : null}
    </View>
  )
}

/** Native peer of the web `SupervisorDrawer`, shown in a bottom sheet by `SupervisorSheet`. */
export default function SupervisorDrawer({
  supervisor,
  queue,
  scopeName,
  onClose,
  initialTab = 'asks',
  highlightKey,
  onOpenRun,
  onOpenChat,
  onAnswer,
  onOpenWork,
  links = {},
  renderFallbackChip,
}: SupervisorDrawerProps) {
  const { theme, status } = useNativeTheme()
  const [tab, setTab] = useState<SupervisorDrawerTab>(initialTab)
  useEffect(() => setTab(initialTab), [initialTab, highlightKey])
  const scroll = useRef<ScrollView>(null)
  const listAt = useRef<number | undefined>(undefined)
  const rowAt = useRef<number | undefined>(undefined)
  const reveal = useCallback(() => {
    if (listAt.current === undefined || rowAt.current === undefined) return
    scroll.current?.scrollTo({
      y: Math.max(0, listAt.current + rowAt.current - SUPERVISOR_SHEET_SCROLL_MARGIN),
      animated: true,
    })
    rowAt.current = undefined
  }, [])
  const view = supervisor.view
  const slots = queue.view?.slots
  const tabs = supervisorDrawerTabs(view, queue.view)
  const teal = palette.teal[500]
  const headerButton = {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: theme.border.default,
    backgroundColor: theme.surface.raised,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  }
  const quiet = { fontSize: 13, color: theme.text.secondary, paddingVertical: 6 }
  return (
    <View style={{ flex: 1, backgroundColor: theme.surface.raised }}>
      <View
        style={{
          gap: 10,
          paddingHorizontal: 12,
          paddingTop: 10,
          borderBottomWidth: 1,
          borderBottomColor: theme.border.subtle,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            accessibilityLabel={SUPERVISOR_DRAWER_COPY.close}
            accessibilityRole="button"
            onPress={onClose}
            style={headerButton}
          >
            <IconChevronDown size={16} color={theme.text.secondary} />
          </Pressable>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: nativeAlpha(teal, 0.12),
              borderWidth: 1,
              borderColor: nativeAlpha(teal, 0.45),
            }}
          >
            <IconShieldCheck size={16} color={palette.teal[600]} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              accessibilityRole="header"
              style={{ fontSize: 16, fontWeight: '600', color: theme.accent.primary }}
            >
              {SUPERVISOR_DRAWER_COPY.title}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
              {scopeName}
            </Text>
          </View>
          <Switch
            checked={view?.enabled ?? false}
            disabled={!view}
            onCheckedChange={(next) => supervisor.setEnabled(next)}
            accessibilityLabel={SUPERVISOR_PANEL_COPY.switchLabel}
          />
          {onOpenChat ? (
            <Pressable
              accessibilityLabel={SUPERVISOR_DRAWER_COPY.openChat}
              accessibilityRole="button"
              onPress={onOpenChat}
              style={headerButton}
            >
              <IconChat size={16} />
            </Pressable>
          ) : null}
        </View>
        {view ? (
          <Text style={{ fontSize: 12.5, color: theme.text.secondary }}>{view.switchDetail}</Text>
        ) : null}
        {queue.view?.capLine && slots ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{queue.view.capLine}</Text>
            <View
              accessibilityLabel={SUPERVISOR_DRAWER_COPY.meterLabel(slots.working, slots.cap)}
              style={{ flexDirection: 'row', gap: 3 }}
            >
              {supervisorSlotMeter(slots).map((filled, i) => (
                <View
                  key={i}
                  testID={filled ? 'slot-filled' : 'slot-free'}
                  style={{
                    width: 12,
                    height: 8,
                    borderRadius: 2,
                    backgroundColor: filled ? status.running.softBorder : theme.border.default,
                  }}
                />
              ))}
            </View>
            {queue.view.waitingLine ? (
              <Text style={{ fontSize: 12, color: theme.text.secondary }}>
                {queue.view.waitingLine}
              </Text>
            ) : null}
          </View>
        ) : null}
        {view ? (
          <Fallback view={view} supervisor={supervisor} renderChip={renderFallbackChip} />
        ) : null}
        {supervisor.error ? (
          <Text style={{ fontSize: 12, color: status.stuck.fg }}>{supervisor.error}</Text>
        ) : null}
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 18 }}>
          {tabs.map((t) => {
            const on = t.id === tab
            return (
              <Pressable
                key={t.id}
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                accessibilityState={{ selected: on }}
                onPress={() => setTab(t.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingVertical: 8,
                  borderBottomWidth: 2,
                  borderBottomColor: on ? theme.accent.primary : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: on ? '600' : '400',
                    color: on ? theme.text.primary : theme.text.secondary,
                  }}
                >
                  {t.label}
                </Text>
                {t.count ? (
                  <View
                    testID={`count-${t.id}`}
                    style={{
                      minWidth: 18,
                      height: 18,
                      paddingHorizontal: 5,
                      borderRadius: 999,
                      borderWidth: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: t.id === 'asks' ? status.on_hold.bg : status.empty.softBg,
                      borderColor: t.id === 'asks' ? 'transparent' : status.empty.softBorder,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: t.id === 'asks' ? status.on_hold.fg : status.empty.softFg,
                      }}
                    >
                      {t.count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </View>
      <ScrollView
        ref={scroll}
        style={{ flex: 1, backgroundColor: theme.surface.base }}
        contentContainerStyle={{ padding: 12, gap: 10 }}
      >
        {tab === 'asks' && view ? (
          view.asks.length === 0 ? (
            <Text style={quiet}>{SUPERVISOR_DRAWER_COPY.noAsks}</Text>
          ) : (
            view.asks.map((ask) => (
              <SupervisorAskCard
                key={ask.key}
                ask={ask}
                {...(onOpenRun ? { onOpenRun } : {})}
                {...(onAnswer ? { onAnswer } : {})}
              />
            ))
          )
        ) : null}
        {tab === 'queue' ? (
          <View
            testID="queue-list"
            onLayout={(e) => {
              listAt.current = e.nativeEvent.layout.y
              reveal()
            }}
          >
            <SupervisorQueueList
              queue={queue}
              {...(onOpenWork ? { onOpen: onOpenWork } : {})}
              {...(highlightKey
                ? {
                    highlightKey,
                    onHighlightAt: (y: number) => {
                      rowAt.current = y
                      reveal()
                    },
                  }
                : {})}
            />
          </View>
        ) : null}
        {tab === 'actions' && view && view.fullAuto.length > 0 ? (
          <View accessibilityLabel={FULL_AUTO_COPY.section} style={{ gap: 8 }}>
            <Text
              style={{
                fontSize: 10,
                fontWeight: '600',
                letterSpacing: 0.6,
                textTransform: 'uppercase',
                color: theme.text.muted,
              }}
            >
              {FULL_AUTO_COPY.section}
            </Text>
            {view.fullAuto.map((card) => (
              <FullAutoCard
                key={card.id}
                card={card}
                at={formatDateTime(new Date(card.at))}
                {...(supervisor.undo ? { onUndo: supervisor.undo } : {})}
                {...(onOpenRun && card.scope
                  ? { onOpenRun: (runId: string) => onOpenRun(runId, card.scope!) }
                  : {})}
              />
            ))}
          </View>
        ) : null}
        {tab === 'actions' && view ? (
          view.actions.length === 0 && view.fullAuto.length === 0 ? (
            <Text style={quiet}>{SUPERVISOR_DRAWER_COPY.noActions}</Text>
          ) : (
            view.actions.map((action) => (
              <ManagerOutcomeCardView
                key={action.id}
                card={action.card}
                standing={action.standing}
                at={formatDateTime(new Date(action.at))}
                links={links}
              />
            ))
          )
        ) : null}
      </ScrollView>
    </View>
  )
}
