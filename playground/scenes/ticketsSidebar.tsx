import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessRun } from 'thefactory-tools/types'
import {
  FilesProvider,
  GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK,
  GROUP_TICKET_SIDEBAR_ROW_LOOK_LABELS,
  GROUP_TICKET_SIDEBAR_ROW_LOOKS,
  groupTicketSidebarView,
  groupTicketsView,
  type GroupTicketPageState,
  type GroupTicketSidebarRowLook,
} from 'thefactory-ui/headless'
import {
  GroupTicketPage,
  GroupTicketsList,
  GroupTicketsSidebarList,
  SegmentedControl,
  TicketsSplitLayout,
} from 'thefactory-ui/web'
import ProcessPipeline from '../../src/web/compound/process/ProcessPipeline'
import type { Scene } from '../showcase/types'
import {
  REVIEWED_TICKETS,
  REVIEWING_COMMITS,
  TABS_NOW,
  oscTickets,
} from './groupTicketTabsFixtures'
import { OnFixtures } from './onFixtures'
import { RUN_AT_APPROVAL, reviewRunPageRoutes } from './reviewRunPageFixtures'
import { PAGE_MERGING, TICKET_MERGES, TICKET_RUNS } from './ticketRunFixtures'

const noop = () => {}

const REVIEWED_KEY = 'OSC-398'
const REVIEW_KEY = 'OSC-402'

const listView = () =>
  groupTicketsView(
    oscTickets('in-review', REVIEWED_TICKETS),
    TABS_NOW,
    REVIEWING_COMMITS,
    TICKET_RUNS,
    TICKET_MERGES,
  )

/** OSC-402's review run at its approval: started at round 1, now on round 2 — its header says round 2. */
const REVIEW_RUN: ProcessRun = {
  ...RUN_AT_APPROVAL,
  title: `Review of ${REVIEW_KEY}, round 1`,
  ticketReview: { ...RUN_AT_APPROVAL.ticketReview!, ticketKey: REVIEW_KEY, round: 1 },
}

function Sidebar({ active, rowLook }: { active: string; rowLook?: GroupTicketSidebarRowLook }) {
  return (
    <GroupTicketsSidebarList
      view={groupTicketSidebarView(listView(), active)}
      onBack={noop}
      onPickTab={noop}
      onOpen={noop}
      onOpenRun={noop}
      {...(rowLook ? { rowLook } : {})}
    />
  )
}

function TicketPane({ state }: { state: GroupTicketPageState }) {
  return (
    <div className="h-full min-h-0 overflow-auto">
      <GroupTicketPage
        state={state}
        onDiscuss={noop}
        onTake={noop}
        onReview={noop}
        onOpenStory={noop}
        onOpenPartStory={noop}
        onOpenRun={noop}
        onOpenChat={noop}
        onRetry={noop}
      />
    </div>
  )
}

function RunPane() {
  return (
    <OnFixtures
      routes={{
        ...reviewRunPageRoutes('approval'),
        '/api/v1/process-runs/{runId}': () => REVIEW_RUN,
      }}
    >
      <FilesProvider>
        <MemoryRouter>
          <ProcessPipeline runId={REVIEW_RUN.id} />
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

const Frame = ({
  children,
  width = 'w-full max-w-[1280px]',
}: {
  children: ReactNode
  width?: string
}) => (
  <div className={`h-[820px] ${width} overflow-hidden border border-(--border-subtle)`}>
    {children}
  </div>
)

function Split({
  active,
  rowLook,
  narrowBack,
  children,
}: {
  active: string
  rowLook?: GroupTicketSidebarRowLook
  narrowBack?: boolean
  children: ReactNode
}) {
  return (
    <Frame>
      <TicketsSplitLayout
        list={<Sidebar active={active} {...(rowLook ? { rowLook } : {})} />}
        onBack={noop}
        {...(narrowBack ? { narrowBack } : {})}
      >
        {children}
      </TicketsSplitLayout>
    </Frame>
  )
}

function ChooseRowLook() {
  const [rowLook, setRowLook] = useState<GroupTicketSidebarRowLook>(
    GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK,
  )
  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl
        ariaLabel="How a sidebar row reads"
        className="self-start"
        value={rowLook}
        onChange={(next) => setRowLook(next as GroupTicketSidebarRowLook)}
        options={GROUP_TICKET_SIDEBAR_ROW_LOOKS.map((value) => ({
          value,
          label: GROUP_TICKET_SIDEBAR_ROW_LOOK_LABELS[value],
        }))}
      />
      <Split active={REVIEWED_KEY} rowLook={rowLook}>
        <TicketPane state={PAGE_MERGING} />
      </Split>
    </div>
  )
}

const Phone = ({ label, children }: { label: string; children: ReactNode }) => (
  <figure className="m-0 flex flex-col gap-1.5">
    <figcaption className="text-[12px] text-(--text-secondary)">{label}</figcaption>
    <div className="h-[760px] w-[390px] overflow-auto border border-(--border-subtle)">
      {children}
    </div>
  </figure>
)

function PhoneFlow() {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <Phone label="Tickets: the whole list">
        <GroupTicketsList
          view={listView()}
          query=""
          onQueryChange={noop}
          onPickTab={noop}
          onOpen={noop}
          onDiscuss={noop}
          onPlan={noop}
          onReview={noop}
          onDismissOffer={noop}
          onOpenStory={noop}
          onOpenRun={noop}
          onOpenSettings={noop}
          onRetry={noop}
          onLoadMore={noop}
        />
      </Phone>
      <Phone label="A row pressed: its ticket alone, the app bar's back to the list">
        <TicketPane state={PAGE_MERGING} />
      </Phone>
    </div>
  )
}

const ROW_LOOK_DESCRIPTIONS: Record<GroupTicketSidebarRowLook, string> = {
  'summary-first':
    'Recommended, the default that ships. The summary first in two lines, as a chat row leads with its title, then the ticket chip and its run in one chip. Reads like the chats sidebar.',
  'key-first':
    'The ticket chip and its run first, then the summary: the Tickets list’s own order, for someone who finds tickets by key.',
}

export const TICKETS_SIDEBAR_SCENES: Scene[] = [
  {
    id: 'tickets-sidebar',
    title: 'Tickets sidebar beside an open ticket or run',
    component: 'GroupTicketsSidebarList · TicketsSplitLayout (GroupTicketsSplit)',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'Once a ticket, its review or any run is opened from the Tickets tab, the tab’s tickets stay in a narrow sidebar on the left — the way the chats sit beside an open chat, in the same column, row tint and section headings. The sidebar keeps the Tickets list’s sections, groups and order (Yours, then Others: Reviewing, To review, Reviewed), the open ticket tinted. A press on a row opens its ticket; its run chip opens its run. Back at the top closes it and goes back to the whole list. The route says it was opened from Tickets — /groups/:groupId/tickets/:ticketKey and /groups/:groupId/tickets/:ticketKey/process-runs/:runId — so a reload keeps the sidebar; a run opened from Processes or a link stays on its own page with none. Below a tablet’s width the sidebar gives way and the app bar’s back goes to the list; the phone app keeps its native list → ticket push.',
    states: [
      {
        id: 'ticket-open',
        title: 'A ticket open, the tickets beside it',
        description:
          'OSC-398 pressed in Reviewing: its page on the right, its row tinted in the sidebar, the rest of the tab in the list’s own groups and order.',
        render: () => (
          <Split active={REVIEWED_KEY}>
            <TicketPane state={PAGE_MERGING} />
          </Split>
        ),
      },
      {
        id: 'review-open',
        title: 'A review run open, the tickets beside it',
        description:
          'OSC-402’s review run opened from its run chip: the run’s page on the right, its ticket tinted in the sidebar. The run started at round 1 and took on round 2: its header says round 2, as its approval does.',
        render: () => (
          <Split active={REVIEW_KEY}>
            <RunPane />
          </Split>
        ),
      },
      ...GROUP_TICKET_SIDEBAR_ROW_LOOKS.map((rowLook) => ({
        id: `row-look-${rowLook}`,
        title: `Rows: ${GROUP_TICKET_SIDEBAR_ROW_LOOK_LABELS[rowLook]}`,
        description: ROW_LOOK_DESCRIPTIONS[rowLook],
        render: () => (
          <Split active={REVIEWED_KEY} rowLook={rowLook}>
            <TicketPane state={PAGE_MERGING} />
          </Split>
        ),
      })),
      {
        id: 'choose-row-look',
        title: 'Pick how a row reads',
        description: 'Switch between the two row looks on the same tickets.',
        render: () => <ChooseRowLook />,
      },
      {
        id: 'narrow-window',
        title: 'A desktop window too narrow for the sidebar',
        description:
          'Below a tablet’s width the sidebar gives way to the open ticket. The desktop app has no app-bar back, so a Back bar stands over the ticket there; the web app’s own back arrow does it on a small screen. Seen at a window under 768px wide.',
        render: () => (
          <Split active={REVIEWED_KEY} narrowBack>
            <TicketPane state={PAGE_MERGING} />
          </Split>
        ),
      },
      {
        id: 'phone',
        title: 'On a phone: the list, then the ticket alone',
        description:
          'No room for a split on a phone: the list fills the screen, a press pushes the ticket or run, and the native back returns to the list. The mobile app works this way already.',
        render: () => <PhoneFlow />,
      },
    ],
  },
]
