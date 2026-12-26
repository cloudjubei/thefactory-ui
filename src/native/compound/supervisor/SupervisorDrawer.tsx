import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { WorkScope } from 'thefactory-tools/types'

import type { CauseMissedRun } from '../../../headless/utils/causeAnswerTypes'
import { useCauseAnswers, type AnswerSupervisorAsk } from '../../../headless/hooks/useCauseAnswers'
import type { UseScopeManagerDefaults } from '../../../headless/hooks/useScopeManagerDefaults'
import type { UseSupervisor } from '../../../headless/hooks/useSupervisor'
import type { UseScopeMemory } from '../../../headless/utils/scopeMemoryTypes'
import type { UseWorkQueue } from '../../../headless/hooks/useWorkQueue'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import { supervisorDrawerTabs, supervisorSlotMeter } from '../../../headless/utils/supervisorDrawer'
import { SUPERVISOR_DRAWER_COPY } from '../../../headless/utils/supervisorDrawerConstants'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import type { SupervisorDrawerTab } from '../../../headless/utils/supervisorDrawerTypes'
import { SCOPE_MANAGER_DEFAULTS_COPY } from '../../../headless/utils/scopeManagerDefaultsConstants'
import { SUPERVISOR_PANEL_COPY } from '../../../headless/utils/supervisorPanelConstants'
import type { SupervisorCauseAskView } from '../../../headless/utils/supervisorCauseAskTypes'
import { formatDateTime } from '../../../headless/utils/time'
import type { WorkQueueRowView } from '../../../headless/utils/workQueueTypes'
import { palette } from '../../../tokens/colors'
import { nativeAlpha } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown, IconShieldCheck } from '../../icons'
import { Switch } from '../../primitives/Switch'
import LaunchManagerChip from '../chat/LaunchManagerChip'
import { ManagerOutcomeCardView, type ManagerCardLinks } from '../chat/ManagerCards'
import FullAutoCard from './FullAutoCard'
import SupervisorAskCard from './SupervisorAskCard'
import SupervisorCauseCard from './SupervisorCauseCard'
import SupervisorMemoryList from './SupervisorMemoryList'
import SupervisorQueueList from './SupervisorQueueList'
import { SUPERVISOR_SHEET_SCROLL_MARGIN } from './supervisorSheetConstants'

const NO_CAUSES: readonly SupervisorCauseAskView[] = []

export type SupervisorDrawerProps = {
  supervisor: Pick<UseSupervisor, 'view' | 'error' | 'setEnabled'> &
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
  /**
   * Answer an ask with one of its ready answers; without it the answers only
   * show. Return how it went, for an answer given to several runs to say which
   * of them did not take it.
   */
  onAnswer?: AnswerSupervisorAsk
  /**
   * Tell the person of a run that did not take an answer given to several,
   * once the drawer is shut or on another tab and its card cannot.
   */
  onMissed?: (run: CauseMissedRun) => void
  /** It is closing: its cards are out of view already. */
  closing?: boolean
  onOpenWork?: (row: WorkQueueRowView) => void
  links?: ManagerCardLinks
  /** The scope's manager defaults, edited with the launch card's manager chip; without them the section is left out. */
  managerDefaults?: UseScopeManagerDefaults
  /** The host's launch model chip, for the defaults' model and fallback; without it they only show. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** The scope's memory, on its own Memory tab; without it the tab is left out. */
  memory?: UseScopeMemory
}

function ManagerDefaults({
  defaults,
  renderModelChip,
}: {
  defaults: UseScopeManagerDefaults
  renderModelChip: SupervisorDrawerProps['renderModelChip'] | undefined
}) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      accessibilityLabel={SCOPE_MANAGER_DEFAULTS_COPY.heading}
      style={{
        gap: 6,
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
      }}
    >
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {SCOPE_MANAGER_DEFAULTS_COPY.heading}
      </Text>
      <LaunchManagerChip
        view={defaults.view}
        modelSlot={defaults.modelSlot}
        {...(renderModelChip ? { renderModelChip } : {})}
        onLimit={defaults.onLimit}
        onAutonomy={defaults.onAutonomy}
        fallback={{
          slot: defaults.fallbackSlot,
          line: defaults.fallbackLine,
          ...(defaults.hasFallback ? { onClear: defaults.clearFallback } : {}),
        }}
      />
      <Text style={{ fontSize: 11.5, color: theme.text.muted }}>
        {SCOPE_MANAGER_DEFAULTS_COPY.hint}
      </Text>
      {defaults.error ? (
        <Text style={{ fontSize: 12, color: status.stuck.fg }}>{defaults.error}</Text>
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
  onAnswer,
  onMissed,
  closing = false,
  onOpenWork,
  links = {},
  managerDefaults,
  renderModelChip,
  memory,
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
  const { answerOne, ...causes } = useCauseAnswers(view?.causeAsks ?? NO_CAUSES, onAnswer, {
    shown: tab === 'asks' && !closing,
    onMissed,
  })
  const slots = queue.view?.slots
  const tabs = supervisorDrawerTabs(
    view && { ...view, causeAsks: causes.offered },
    queue.view,
    memory ? (memory.view ? { count: memory.view.count } : {}) : undefined,
  )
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
        {managerDefaults ? (
          <ManagerDefaults defaults={managerDefaults} renderModelChip={renderModelChip} />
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
          view.asks.length === 0 && causes.cards.length === 0 ? (
            <Text style={quiet}>{SUPERVISOR_DRAWER_COPY.noAsks}</Text>
          ) : (
            <>
              {causes.cards.map(({ key, cause, answered }) => (
                <SupervisorCauseCard
                  key={key}
                  cause={cause}
                  {...(answered ? { answered } : {})}
                  {...(onOpenRun ? { onOpenRun } : {})}
                  {...(answerOne ? { onAnswer: answerOne, onAnswerAll: causes.answerAll } : {})}
                />
              ))}
              {view.asks.map((ask) => (
                <SupervisorAskCard
                  key={ask.key}
                  ask={ask}
                  {...(onOpenRun ? { onOpenRun } : {})}
                  {...(answerOne ? { onAnswer: answerOne } : {})}
                />
              ))}
            </>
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
        {tab === 'memory' && memory ? (
          <SupervisorMemoryList memory={memory} {...(onOpenRun ? { onOpenRun } : {})} />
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
