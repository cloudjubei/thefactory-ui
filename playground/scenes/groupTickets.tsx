import { useState } from 'react'
import {
  GROUP_TICKETS_DEFAULT_LAYOUT,
  GROUP_TICKETS_LAYOUT_LABELS,
  GROUP_TICKETS_LAYOUTS,
  groupTicketsView,
  type GroupTicketsLayout,
  type GroupTicketsShown,
  type GroupTicketsState,
} from 'thefactory-ui/headless'
import { GroupTicketsList, SegmentedControl } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  AZURE_MINE,
  AZURE_NEXT,
  AZURE_OTHERS,
  FOUND,
  listOf,
  MINE,
  NEXT,
  NOT_READ,
  OTHERS,
  OTHERS_REVIEWED,
  pickedActions,
  read,
  REFERENCES_READ,
  STARTED,
  ticketsState,
  type TicketsStateOver,
  WORKED,
} from './groupTicketsFixtures'

const noop = () => {}
const JIRA_DOWN = 'Jira answered 503: try again soon.'

type Options = {
  state?: TicketsStateOver
  layout?: GroupTicketsLayout
  shownFirst?: GroupTicketsShown
  /** Offer Review on every row. */
  review?: boolean
}

function Tab({ state, layout, shownFirst, review }: Options) {
  return (
    <GroupTicketsList
      view={groupTicketsView(ticketsState(state))}
      query={state?.search?.query ?? ''}
      onQueryChange={noop}
      onDiscuss={noop}
      onPlan={noop}
      onOpen={noop}
      onPickTab={noop}
      onOpenStory={noop}
      onOpenSettings={noop}
      onRetry={noop}
      onLoadMore={noop}
      {...(review ? { onReview: noop } : {})}
      {...(layout ? { layout } : {})}
      {...(shownFirst ? { shownFirst } : {})}
    />
  )
}

const tab = (options: Options = {}) => <Tab {...options} />

/**
 * The tab with tickets picked to take, as the store keeps them: a press picks
 * or unpicks at once, with the references its page names, and Take or Take
 * together shows the take on its way.
 */
function TogetherTab({ state = {} }: { state?: TicketsStateOver }) {
  const [held, setHeld] = useState(() => ticketsState(state))
  return (
    <GroupTicketsList
      view={groupTicketsView(held)}
      query=""
      onQueryChange={noop}
      onDiscuss={noop}
      onPlan={noop}
      onOpen={noop}
      onPickTab={noop}
      onOpenStory={noop}
      onOpenSettings={noop}
      onRetry={noop}
      onLoadMore={noop}
      together={pickedActions(setHeld)}
    />
  )
}

const TWO_PICKED: TicketsStateOver = { picked: ['OSC-418', 'OSC-430'] }
const ONE_READ: TicketsStateOver = {
  picked: ['OSC-418'],
  referencesRead: { 'OSC-418': REFERENCES_READ['OSC-418']! },
}
const TWO_READ: TicketsStateOver = { ...TWO_PICKED, referencesRead: REFERENCES_READ }

const togetherStates: SceneState[] = [
  {
    id: 'take-together-pickable',
    title: 'Rows to pick',
    description:
      'Every ticket that can be taken has a tick box at its start; a started one has none. Take ticket on its own row is unchanged.',
    render: () => <TogetherTab />,
  },
  {
    id: 'take-together-one',
    title: 'One picked, page not read yet',
    description:
      'The bar comes up at once with Take for the one ticket. Its row names only its parent, OSC-400, as a suggested reference until its page is read.',
    render: () => <TogetherTab state={{ picked: ['OSC-418'] }} />,
  },
  {
    id: 'take-one-suggested',
    title: 'One picked, suggested references',
    description:
      'Its page read: the tickets it links to and names sit as chips under Reference tickets, sent with Take unless removed with ×. Typing adds more.',
    render: () => <TogetherTab state={ONE_READ} />,
  },
  {
    id: 'take-one-removed',
    title: 'A suggestion removed',
    description:
      'OSC-287 removed: it is not sent, and stays out while tickets are picked. Clearing the picks forgets it.',
    render: () => <TogetherTab state={{ ...ONE_READ, referencesRemoved: ['OSC-287'] }} />,
  },
  {
    id: 'take-one-starting',
    title: 'Taking one',
    description:
      'Take pressed: the row and the bar show it starting at once, with the references kept. The row’s own Take does the same for a picked ticket.',
    render: () => (
      <TogetherTab
        state={{ ...ONE_READ, references: 'OSC-436', starting: { key: 'OSC-418', action: 'plan' } }}
      />
    ),
  },
  {
    id: 'take-together-suggested',
    title: 'Two picked, suggestions merged',
    description:
      'Each picked ticket’s suggestions, merged in the order picked, each once: OSC-400 shows once for both.',
    render: () => <TogetherTab state={TWO_READ} />,
  },
  {
    id: 'take-together-picked',
    title: 'Two picked',
    description:
      'Two tickets picked, in the order picked: Take together opens one plan in the first one’s chat, the other taken with it. Reference tickets are typed or picked, read for the plan only.',
    render: () => <TogetherTab state={TWO_PICKED} />,
  },
  {
    id: 'take-together-references',
    title: 'Picking a reference ticket',
    description:
      'Typing in Reference tickets offers the tickets read here that match, by key or words; a press puts its key in place of the word.',
    render: () => <TogetherTab state={{ ...TWO_PICKED, references: 'OSC-287, goal' }} />,
  },
  {
    id: 'take-together-starting',
    title: 'Taking them together',
    description:
      'Pressed: every picked row and the bar show it starting at once; nothing else can start until it opens.',
    render: () => (
      <TogetherTab
        state={{
          ...TWO_PICKED,
          references: 'OSC-287',
          starting: { key: 'OSC-418', action: 'plan', alsoKeys: ['OSC-430'] },
        }}
      />
    ),
  },
  {
    id: 'take-together-refused',
    title: 'Refused',
    description:
      'The backend refused: why, on top, and the picks and references kept, so one can be unpicked and the rest taken again.',
    render: () => (
      <TogetherTab
        state={{
          ...TWO_PICKED,
          references: 'OSC-287',
          startError: 'OSC-430 is already linked to a group story.',
        }}
      />
    ),
  },
  {
    id: 'take-together-phone',
    title: 'Two picked, on a phone',
    description: 'The small-screen width: the mobile app’s native screen follows this.',
    render: () => (
      <div className="w-[390px] max-w-full">
        <TogetherTab state={TWO_PICKED} />
      </div>
    ),
  },
]
const phone = (options: Options = {}) => <div className="w-[390px] max-w-full">{tab(options)}</div>

const AZURE_STATE: TicketsStateOver = {
  mine: read(listOf(AZURE_MINE, { provider: 'azure-devops', nextTicketKey: AZURE_NEXT.key })),
  sprint: read(listOf(AZURE_OTHERS, { provider: 'azure-devops' })),
}

const searched = (query: string, over: Partial<GroupTicketsState['search']> = {}) => ({
  search: { ...NOT_READ, query, ...over },
})

function ChooseLayout() {
  const [layout, setLayout] = useState<GroupTicketsLayout>(GROUP_TICKETS_DEFAULT_LAYOUT)
  return (
    <div className="flex flex-col gap-1">
      <div className="px-4 pt-4">
        <SegmentedControl
          ariaLabel="Layout"
          value={layout}
          onChange={(next) => setLayout(next as GroupTicketsLayout)}
          options={GROUP_TICKETS_LAYOUTS.map((value) => ({
            value,
            label: GROUP_TICKETS_LAYOUT_LABELS[value],
          }))}
        />
      </div>
      {tab({ layout })}
    </div>
  )
}

const LAYOUT_DESCRIPTIONS: Record<GroupTicketsLayout, string> = {
  sections:
    'The default that ships. Yours, the next ticket on top, then the rest of the sprint under them: one scroll, and nothing to switch to find a ticket.',
  segmented:
    'One list at a time, with a count on each. The shortest page and the least to read, but the rest of the sprint is a press away and no longer in view.',
  columns:
    'Yours beside the rest of the sprint on a wide page; stacked on a narrow one, where it is the first layout. The most at once, with half the width for each summary.',
}

const layoutStates: SceneState[] = GROUP_TICKETS_LAYOUTS.flatMap((layout) => [
  {
    id: `layout-${layout}`,
    title: GROUP_TICKETS_LAYOUT_LABELS[layout],
    description: LAYOUT_DESCRIPTIONS[layout],
    render: () => tab({ layout }),
  },
  {
    id: `layout-${layout}-phone`,
    title: `${GROUP_TICKETS_LAYOUT_LABELS[layout]}, on a phone`,
    description: 'The small-screen width: the mobile app’s native screen follows this.',
    render: () => phone({ layout }),
  },
])

export const GROUP_TICKETS_SCENES: Scene[] = [
  {
    id: 'group-tickets',
    title: 'Tickets tab',
    component: 'GroupTicketsList',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'A group’s Tickets tab, right after Stories. The person’s tickets first, the next one to take on top of them, then the rest of the open sprint, and a search that finds any ticket by key or words, Done ones too. Pressing a row opens its discussion. Take ticket shows only on a ticket that can be taken, so a started one reads at a glance as one to talk about. A ticket with a group story links to it. Three layouts to pick from; One after the other ships.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three layouts on the tab itself, with the switch above them.',
        render: () => <ChooseLayout />,
      },
      ...layoutStates,
      ...togetherStates,
      {
        id: 'segmented-others',
        title: 'One list at a time, on Others',
        description: 'The next ticket stays with Yours.',
        render: () => tab({ layout: 'segmented', shownFirst: 'others' }),
      },
      {
        id: 'all-started',
        title: 'Nothing left to take',
        description: 'No next ticket, and every row offers Discuss alone.',
        render: () => tab({ state: { mine: read(listOf([WORKED, STARTED])) } }),
      },
      {
        id: 'nothing-assigned',
        title: 'Nothing assigned',
        description: 'The rest of the sprint can still be discussed.',
        render: () => tab({ state: { mine: read(listOf([])) } }),
      },
      {
        id: 'empty-sprint',
        title: 'An empty sprint',
        render: () => tab({ state: { mine: read(listOf([])), sprint: read(listOf([])) } }),
      },
      {
        id: 'only-next',
        title: 'The next ticket is all there is',
        render: () =>
          tab({
            state: {
              mine: read(listOf([NEXT], { nextTicketKey: NEXT.key })),
              sprint: read(listOf([])),
            },
          }),
      },
      {
        id: 'discussion-opening',
        title: 'A discussion opening',
        description: 'One chat at a time: the other rows wait; chips and story links still open.',
        render: () => tab({ state: { starting: { key: WORKED.key, action: 'discuss' } } }),
      },
      {
        id: 'plan-starting',
        title: 'A plan starting',
        render: () => tab({ state: { starting: { key: NEXT.key, action: 'plan' } } }),
      },
      {
        id: 'start-refused',
        title: 'A chat that did not open',
        description: 'The backend’s reason. The lists are read again, as they may be stale.',
        render: () =>
          tab({
            state: { startError: 'OSC-418 is In Progress, so it can be discussed but not taken.' },
          }),
      },
      {
        id: 'review',
        title: 'Review on every row',
        description:
          'Review, beside Discuss, opens the paste box for a colleague’s update on that ticket.',
        render: () => tab({ review: true }),
      },
      {
        id: 'review-open',
        title: 'A ticket with a review',
        description: 'Review open, like Chat open, and its Review reads Next round.',
        render: () => tab({ review: true, state: { sprint: read(listOf(OTHERS_REVIEWED)) } }),
      },
      {
        id: 'review-starting',
        title: 'Review rounds starting',
        description:
          'At once after Start: one ticket’s files going up, another’s round starting. Each on its own, beside a chat opening, and pressing again does nothing.',
        render: () =>
          tab({
            review: true,
            state: {
              sprint: read(listOf(OTHERS_REVIEWED)),
              reviewing: {
                'OSC-402': { step: 'uploading', done: 2, total: 6 },
                'OSC-415': { step: 'starting' },
              },
            },
          }),
      },
      {
        id: 'review-phone',
        title: 'Review, on a phone',
        render: () =>
          phone({
            review: true,
            state: {
              sprint: read(listOf(OTHERS_REVIEWED)),
              reviewing: { 'OSC-415': { step: 'uploading', done: 1, total: 3 } },
            },
          }),
      },
      {
        id: 'search-key',
        title: 'Found by key',
        description: 'The lists give way to the results. A Done ticket can be discussed.',
        render: () =>
          tab({
            state: searched('osc-287', { ...read(listOf([FOUND[0]!])) }),
          }),
      },
      {
        id: 'search-words',
        title: 'Found by words',
        description: 'Any ticket: Done, someone else’s, or one that can still be taken.',
        render: () => tab({ state: searched('renewal', { ...read(listOf(FOUND)) }) }),
      },
      {
        id: 'search-phone',
        title: 'Found by words, on a phone',
        render: () => phone({ state: searched('renewal', { ...read(listOf(FOUND)) }) }),
      },
      {
        id: 'searching',
        title: 'Searching',
        render: () => tab({ state: searched('renewal') }),
      },
      {
        id: 'search-none',
        title: 'Nothing found',
        render: () => tab({ state: searched('znr-780', { ...read(listOf([])) }) }),
      },
      {
        id: 'search-failed',
        title: 'A search that failed',
        description: 'Jira’s words, and a way to try again.',
        render: () => tab({ state: searched('renewal', { readError: JIRA_DOWN }) }),
      },
      {
        id: 'more-pages',
        title: 'A sprint of more than one page',
        render: () =>
          tab({
            state: {
              mine: {
                ...read(listOf(MINE, { nextTicketKey: NEXT.key, nextPageToken: 'p2' })),
                loadingMore: true,
              },
              sprint: read(listOf(OTHERS, { nextPageToken: 'p2' })),
            },
          }),
      },
      {
        id: 'loading',
        title: 'Being read',
        render: () => tab({ state: { mine: NOT_READ, sprint: NOT_READ } }),
      },
      {
        id: 'others-loading',
        title: 'Yours read, the rest still coming',
        render: () => tab({ state: { sprint: NOT_READ } }),
      },
      {
        id: 'read-failed',
        title: 'Jira could not be read',
        description: 'Both lists failed the same way, so it is said once.',
        render: () =>
          tab({
            state: {
              mine: { ...NOT_READ, readError: JIRA_DOWN },
              sprint: { ...NOT_READ, readError: JIRA_DOWN },
            },
          }),
      },
      {
        id: 'others-failed',
        title: 'The rest of the sprint could not be read',
        description: 'Yours stay on screen.',
        render: () => tab({ state: { sprint: { ...NOT_READ, readError: JIRA_DOWN } } }),
      },
      {
        id: 'azure-devops',
        title: 'A group on Azure DevOps',
        description:
          'A group bound to Azure DevOps reads its work items into the same tab, through the same rows: the work item’s number is its key, each state is coloured by its category (New grey, Active blue, Resolved green), and every chip carries Azure DevOps’s mark and opens the work item there. Nothing on the tab says Jira. Fixed sample data: no Azure DevOps is read.',
        render: () => tab({ state: AZURE_STATE }),
      },
      {
        id: 'azure-devops-phone',
        title: 'A group on Azure DevOps, on a phone',
        render: () => phone({ state: AZURE_STATE }),
      },
      {
        id: 'no-connection',
        title: 'A group with no ticket connection',
        description:
          'A short line and the way to Settings → Group. It names no ticket system: the group could bind Jira or Azure DevOps.',
        render: () =>
          tab({
            state: {
              mine: read({ connected: false, tickets: [], reviewOfferCount: 0 }),
              sprint: read({ connected: false, tickets: [], reviewOfferCount: 0 }),
            },
          }),
      },
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: GROUP_TICKETS_LAYOUTS.map((id) => ({
          id,
          label: GROUP_TICKETS_LAYOUT_LABELS[id],
        })),
        default: GROUP_TICKETS_DEFAULT_LAYOUT,
      },
    ],
    presets: GROUP_TICKETS_LAYOUTS.map((id) => ({
      id,
      name: GROUP_TICKETS_LAYOUT_LABELS[id],
      values: { layout: id },
    })),
    play: (values) =>
      tab({ layout: (values.layout ?? GROUP_TICKETS_DEFAULT_LAYOUT) as GroupTicketsLayout }),
  },
]
