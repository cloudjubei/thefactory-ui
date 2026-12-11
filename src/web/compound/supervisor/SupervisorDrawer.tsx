import { useEffect, useState, type ReactNode } from 'react'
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
import { IconChat, IconChevron, IconShieldCheck } from '../../icons'
import { Switch } from '../../primitives/Switch'
import { ManagerOutcomeCardView, type ManagerCardLinks } from '../chat/ManagerCards'
import FullAutoCard from './FullAutoCard'
import SupervisorAskCard from './SupervisorAskCard'
import SupervisorQueueList from './SupervisorQueueList'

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
  /** Open a run's page. */
  onOpenRun?: (runId: string, scope: WorkScope) => void
  /** Open the supervisor's chat. */
  onOpenChat?: () => void
  /** Answer an ask with one of its ready answers; without it the answers only show. */
  onAnswer?: (ask: SupervisorAskView, answer: SupervisorAnswerView) => void
  /** Open a queued entry's story or group story. */
  onOpenWork?: (row: WorkQueueRowView) => void
  links?: ManagerCardLinks
  /** The host's launch model chip, for the Overseer's fallback model; without it the fallback only shows. */
  renderFallbackChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const HEADER_BUTTON =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover)'

function Fallback({
  view,
  supervisor,
  renderChip,
}: {
  view: SupervisorPanelView
  supervisor: SupervisorDrawerProps['supervisor']
  renderChip: SupervisorDrawerProps['renderFallbackChip'] | undefined
}) {
  const fallback = view.fallback
  if (!fallback) return null
  return (
    <div className="flex flex-col gap-1">
      {renderChip ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] text-(--text-secondary)">
            {SUPERVISOR_PANEL_COPY.fallbackLabel}
          </span>
          {renderChip(supervisorFallbackSlot(fallback, supervisor.setFallbackModel))}
          {fallback.model ? (
            <button
              type="button"
              aria-label={SUPERVISOR_PANEL_COPY.clearFallbackLabel}
              onClick={() => supervisor.setFallbackModel(null)}
              className="inline-flex h-6 items-center rounded-md border border-(--border-default) bg-(--surface-raised) px-2 text-[12px] text-(--text-primary) hover:bg-(--surface-hover)"
            >
              {SUPERVISOR_PANEL_COPY.clearFallback}
            </button>
          ) : null}
        </div>
      ) : null}
      {view.fallbackLine ? (
        <span className="text-[12px] text-(--text-muted)">{view.fallbackLine}</span>
      ) : null}
      {view.fallbackUses ? (
        <span className="text-[12px] text-(--text-muted)">{view.fallbackUses}</span>
      ) : null}
    </div>
  )
}

function Meter({ working, cap }: { working: number; cap: number }) {
  return (
    <span
      role="img"
      aria-label={SUPERVISOR_DRAWER_COPY.meterLabel(working, cap)}
      className="flex gap-[3px]"
    >
      {supervisorSlotMeter({ working, cap }).map((filled, i) => (
        <span
          key={i}
          data-filled={filled}
          className="h-2 w-3 rounded-[2px]"
          style={{
            background: filled ? 'var(--status-running-soft-border)' : 'var(--border-default)',
          }}
        />
      ))}
    </span>
  )
}

/**
 * A scope's supervisor, docked beside the page: its switch and what it means
 * now, the run slots in use, the Overseer's fallback model, and three tabs —
 * what it asks the person with its answers ready, the queue in the order it
 * starts, and what it did: full auto's answers with their checks and Undo
 * first, then the manager's Handled cards. A row's queue chip
 * opens it on Queue with that row outlined. Native peer:
 * `native/compound/supervisor/SupervisorDrawer`.
 */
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
  const [tab, setTab] = useState<SupervisorDrawerTab>(initialTab)
  useEffect(() => setTab(initialTab), [initialTab, highlightKey])
  const view = supervisor.view
  const slots = queue.view?.slots
  const tabs = supervisorDrawerTabs(view, queue.view)
  return (
    <aside
      aria-label={SUPERVISOR_DRAWER_COPY.title}
      className="flex h-full min-h-0 flex-col bg-(--surface-raised)"
    >
      <header className="flex shrink-0 flex-col gap-2.5 border-b border-(--border-subtle) px-3 pt-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label={SUPERVISOR_DRAWER_COPY.close}
            title={SUPERVISOR_DRAWER_COPY.close}
            className={HEADER_BUTTON}
          >
            <IconChevron className="size-4" style={{ transform: 'rotate(90deg)' }} />
          </button>
          <span
            aria-hidden
            className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg text-(--color-teal-600)"
            style={{
              background: 'color-mix(in srgb, var(--color-teal-500) 12%, transparent)',
              border: '1px solid color-mix(in srgb, var(--color-teal-500) 45%, transparent)',
            }}
          >
            <IconShieldCheck className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="m-0 text-[16px] font-semibold text-(--accent-primary)">
              {SUPERVISOR_DRAWER_COPY.title}
            </h2>
            <span className="truncate text-[12px] text-(--text-secondary)">{scopeName}</span>
          </div>
          <Switch
            checked={view?.enabled ?? false}
            disabled={!view}
            onCheckedChange={(next) => supervisor.setEnabled(next)}
            ariaLabel={SUPERVISOR_PANEL_COPY.switchLabel}
          />
          {onOpenChat ? (
            <button
              type="button"
              onClick={onOpenChat}
              aria-label={SUPERVISOR_DRAWER_COPY.openChat}
              title={SUPERVISOR_DRAWER_COPY.openChat}
              className={HEADER_BUTTON}
            >
              <IconChat className="size-4" />
            </button>
          ) : null}
        </div>
        {view ? (
          <span className="text-[12.5px] text-(--text-secondary)">{view.switchDetail}</span>
        ) : null}
        {queue.view?.capLine && slots ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[12px] text-(--text-secondary)">{queue.view.capLine}</span>
            <Meter working={slots.working} cap={slots.cap} />
            {queue.view.waitingLine ? (
              <span className="text-[12px] text-(--text-secondary)">{queue.view.waitingLine}</span>
            ) : null}
          </div>
        ) : null}
        {view ? (
          <Fallback view={view} supervisor={supervisor} renderChip={renderFallbackChip} />
        ) : null}
        {supervisor.error ? (
          <div className="text-[12px] text-(--status-stuck-fg)">{supervisor.error}</div>
        ) : null}
        <div role="tablist" aria-label={SUPERVISOR_DRAWER_COPY.tabs} className="flex gap-4">
          {tabs.map((t) => {
            const on = t.id === tab
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-0.5 py-2 text-[13px] ${
                  on
                    ? 'border-(--accent-primary) font-semibold text-(--text-primary)'
                    : 'border-transparent text-(--text-secondary) hover:text-(--text-primary)'
                }`}
              >
                <span>{t.label}</span>
                {t.count ? (
                  <span
                    data-count={t.id}
                    className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border px-1.5 text-[11px] font-bold"
                    style={
                      t.id === 'asks'
                        ? {
                            background: 'var(--status-on_hold-bg)',
                            color: 'var(--status-on_hold-fg)',
                            borderColor: 'transparent',
                          }
                        : {
                            background: 'var(--status-empty-soft-bg)',
                            color: 'var(--status-empty-soft-fg)',
                            borderColor: 'var(--status-empty-soft-border)',
                          }
                    }
                  >
                    {t.count}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </header>
      <div
        role="tabpanel"
        aria-label={tabs.find((t) => t.id === tab)?.label}
        className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-(--surface-base) p-3"
      >
        {tab === 'asks' && view ? (
          view.asks.length === 0 ? (
            <span className="px-0.5 py-1.5 text-[13px] text-(--text-secondary)">
              {SUPERVISOR_DRAWER_COPY.noAsks}
            </span>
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
          <SupervisorQueueList
            queue={queue}
            {...(onOpenWork ? { onOpen: onOpenWork } : {})}
            {...(highlightKey ? { highlightKey } : {})}
          />
        ) : null}
        {tab === 'actions' && view && view.fullAuto.length > 0 ? (
          <section aria-label={FULL_AUTO_COPY.section} className="flex flex-col gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
              {FULL_AUTO_COPY.section}
            </span>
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
          </section>
        ) : null}
        {tab === 'actions' && view ? (
          view.actions.length === 0 && view.fullAuto.length === 0 ? (
            <span className="px-0.5 py-1.5 text-[13px] text-(--text-secondary)">
              {SUPERVISOR_DRAWER_COPY.noActions}
            </span>
          ) : (
            view.actions.map((action) => (
              <div
                key={action.id}
                onClick={() =>
                  action.runId && action.projectId
                    ? onOpenRun?.(action.runId, { kind: 'project', projectId: action.projectId })
                    : undefined
                }
                className={action.runId && onOpenRun ? 'cursor-pointer' : ''}
              >
                <ManagerOutcomeCardView
                  card={action.card}
                  standing={action.standing}
                  at={formatDateTime(new Date(action.at))}
                  links={links}
                />
              </div>
            ))
          )
        ) : null}
      </div>
    </aside>
  )
}
