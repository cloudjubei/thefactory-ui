import { useMemo, type ReactNode } from 'react'
import type { WorkScope } from 'thefactory-tools/types'

import {
  GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK,
  GROUP_TICKET_SIDEBAR_TEXT,
  groupTicketSidebarView,
  useGroupTickets,
  type GroupTicketRow,
  type GroupTicketSidebarRowLook,
  type GroupTicketSidebarSection,
  type GroupTicketSidebarView,
  type TicketRunOpen,
} from '../../../headless'
import type { ChatContext } from '../../../headless/api'
import { IconChevronLeft } from '../../icons'
import TicketChip from '../chips/TicketChip'
import { LIST_ROW_ACTIVE_STYLE, LIST_SECTION_HEADING_CLASS } from '../chat/chatListRowConstants'
import ListDetailSplit from '../shell/ListDetailSplit'
import { rowPress, TabMenu } from './GroupTicketsList'
import { openTicketRun } from './GroupTicketsScreen'
import { TicketRunChip } from './TicketRunState'

export type GroupTicketsSidebarListProps = {
  view: GroupTicketSidebarView
  /** Close the open ticket or run: back to the whole Tickets list. */
  onBack: () => void
  /** Show another tab's tickets. */
  onPickTab: (tabId: string) => void
  /** Open a ticket's page: what a press on its row does. */
  onOpen: (ticketKey: string) => void
  /** Open the run working a ticket, given the ticket's key. Without it the run is only said. */
  onOpenRun?: (open: TicketRunOpen, ticketKey: string) => void
  /** How a row reads. */
  rowLook?: GroupTicketSidebarRowLook
}

const NOTE_CLASS = 'px-3 py-4 text-[12.5px] text-(--text-secondary)'
const SUB_HEADING_CLASS = 'px-2 pt-1.5 pb-0.5 text-[11px] font-medium text-(--text-muted)'

/**
 * The tickets beside an open ticket or run, as the chats sit beside an open
 * chat: Back to the whole Tickets list, the tab on screen in a menu, then the
 * tab's tickets in the list's own sections, groups and order, the open one
 * tinted. A press on a row opens its ticket; its run chip opens its run.
 */
export function GroupTicketsSidebarList({
  view,
  onBack,
  onPickTab,
  onOpen,
  onOpenRun,
  rowLook = GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK,
}: GroupTicketsSidebarListProps) {
  return (
    <nav aria-label={GROUP_TICKET_SIDEBAR_TEXT.label} className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 px-2 pt-2.5 pb-1.5">
        <BackButton onBack={onBack} />
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-(--text-primary)">
          {GROUP_TICKET_SIDEBAR_TEXT.label}
        </span>
      </div>
      {view.kind === 'note' ? (
        <p className={NOTE_CLASS}>{view.line}</p>
      ) : (
        <>
          <div className="flex shrink-0 px-3 pb-2">
            <TabMenu tabs={view.tabs} active={view.tab} onPick={onPickTab} className="w-full" />
          </div>
          <div className="flex-1 overflow-auto px-1.5 pb-2">
            {view.sections.map((section) => (
              <SidebarSection
                key={section.id}
                section={section}
                active={view.active}
                rowLook={rowLook}
                onOpen={onOpen}
                onOpenRun={onOpenRun}
              />
            ))}
            {view.emptyLine ? <p className={NOTE_CLASS}>{view.emptyLine}</p> : null}
          </div>
        </>
      )}
    </nav>
  )
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      title={GROUP_TICKET_SIDEBAR_TEXT.backHint}
      className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[13px] text-(--text-secondary) hover:bg-(--surface-hover) hover:text-(--text-primary)"
    >
      <IconChevronLeft className="size-4" />
      {GROUP_TICKET_SIDEBAR_TEXT.back}
    </button>
  )
}

function SidebarSection({
  section,
  active,
  rowLook,
  onOpen,
  onOpenRun,
}: {
  section: GroupTicketSidebarSection
  active: string | undefined
  rowLook: GroupTicketSidebarRowLook
  onOpen: (ticketKey: string) => void
  onOpenRun: GroupTicketsSidebarListProps['onOpenRun']
}) {
  return (
    <section aria-label={section.heading} className="flex flex-col gap-px">
      <div className={`${LIST_SECTION_HEADING_CLASS} text-(--text-secondary)`}>
        {section.heading}
      </div>
      {section.groups.map((group) => (
        <div
          key={group.id}
          role={group.heading ? 'group' : undefined}
          aria-label={group.heading}
          className="flex flex-col gap-px"
        >
          {group.heading ? (
            <div className={SUB_HEADING_CLASS}>
              {group.heading}
              <span className="ml-1.5 tabular-nums">{group.rows.length}</span>
            </div>
          ) : null}
          {group.rows.map((row) => (
            <SidebarRow
              key={row.key}
              row={row}
              active={row.key === active}
              rowLook={rowLook}
              onOpen={onOpen}
              onOpenRun={onOpenRun}
            />
          ))}
        </div>
      ))}
    </section>
  )
}

function SidebarRow({
  row,
  active,
  rowLook,
  onOpen,
  onOpenRun,
}: {
  row: GroupTicketRow
  active: boolean
  rowLook: GroupTicketSidebarRowLook
  onOpen: (ticketKey: string) => void
  onOpenRun: GroupTicketsSidebarListProps['onOpenRun']
}) {
  const loud = row.run?.asks === true
  const summary = (
    <span
      className={`line-clamp-2 min-w-0 text-(--text-primary) ${
        rowLook === 'summary-first' ? 'text-[13px]' : 'text-[12.5px]'
      }`}
      style={{ fontWeight: loud && rowLook === 'summary-first' ? 650 : 500 }}
    >
      {row.summary}
    </span>
  )
  const quiet = row.run ? undefined : (row.reviewNews?.line ?? row.offer?.label)
  const chips: ReactNode = (
    <span className="flex min-w-0 flex-wrap items-center gap-1.5">
      <TicketChip view={row.chip} />
      {row.run ? (
        <TicketRunChip
          run={row.run}
          onOpen={onOpenRun ? (open: TicketRunOpen) => onOpenRun(open, row.key) : undefined}
        />
      ) : quiet ? (
        <span className="min-w-0 truncate text-[11.5px] text-(--text-secondary)">{quiet}</span>
      ) : null}
    </span>
  )
  return (
    <div
      {...rowPress(row, onOpen)}
      aria-current={active ? 'true' : undefined}
      className={`flex w-full cursor-pointer flex-col gap-1 rounded-[9px] border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-(--focus-ring) ${
        active ? '' : 'border-transparent hover:bg-(--surface-hover)'
      }`}
      style={active ? LIST_ROW_ACTIVE_STYLE : undefined}
    >
      {rowLook === 'summary-first' ? (
        <>
          {summary}
          {chips}
        </>
      ) : (
        <>
          {chips}
          {summary}
        </>
      )}
    </div>
  )
}

export type GroupTicketsSidebarProps = Pick<
  GroupTicketsSidebarListProps,
  'onBack' | 'onOpen' | 'rowLook'
> & {
  groupId: string
  /** The open ticket's key, tinted in the list. */
  activeKey?: string
  /** Open the group story a ticket's group run works. */
  onOpenStory: (groupStoryId: string) => void
  /** Open a run working a ticket, with the ticket's key. */
  onOpenRun: (scope: WorkScope, runId: string, ticketKey?: string) => void
  /** Open a reviewed ticket's review chat. */
  onOpenChat: (context: ChatContext) => void
}

/** The tickets sidebar of a group, live: the same tickets and tab as its Tickets tab. */
export function GroupTicketsSidebar({
  groupId,
  activeKey,
  onOpenStory,
  onOpenRun,
  onOpenChat,
  ...rest
}: GroupTicketsSidebarProps) {
  const { view, pickTab } = useGroupTickets(groupId)
  const sidebar = useMemo(() => groupTicketSidebarView(view, activeKey), [view, activeKey])
  return (
    <GroupTicketsSidebarList
      view={sidebar}
      onPickTab={pickTab}
      onOpenRun={(open, ticketKey) =>
        openTicketRun(open, groupId, { onOpenStory, onOpenRun, onOpenChat }, ticketKey)
      }
      {...rest}
    />
  )
}

export type TicketsSplitLayoutProps = {
  /** The tickets sidebar. */
  list: ReactNode
  /** Back to the whole Tickets list. */
  onBack: () => void
  /** Below a tablet's width, where the sidebar gives way, a Back bar over the open item — for a host with no app-bar back of its own. */
  narrowBack?: boolean
  /** The open ticket's page or run. */
  children: ReactNode
}

/** The tickets sidebar beside the open ticket or run, and the Back bar a narrow window needs. */
export function TicketsSplitLayout({
  list,
  onBack,
  narrowBack,
  children,
}: TicketsSplitLayoutProps) {
  return (
    <ListDetailSplit list={list}>
      {narrowBack ? (
        <div className="flex shrink-0 border-b border-(--border-subtle) px-2 py-1 md:hidden">
          <BackButton onBack={onBack} />
        </div>
      ) : null}
      {children}
    </ListDetailSplit>
  )
}

export type GroupTicketsSplitProps = GroupTicketsSidebarProps &
  Pick<TicketsSplitLayoutProps, 'narrowBack' | 'children'>

/**
 * A ticket or run opened from the Tickets tab, with the tab's tickets in a
 * sidebar beside it — the way the chats sit beside an open chat.
 */
export function GroupTicketsSplit({ narrowBack, children, ...sidebar }: GroupTicketsSplitProps) {
  return (
    <TicketsSplitLayout
      list={<GroupTicketsSidebar {...sidebar} />}
      onBack={sidebar.onBack}
      {...(narrowBack ? { narrowBack } : {})}
    >
      {children}
    </TicketsSplitLayout>
  )
}
