import { describe, expect, it } from 'vitest'
import type { ProcessRun } from 'thefactory-tools/types'
import {
  groupRunStartedWords,
  groupStoryTicketChips,
  groupStoryTicketRefs,
  groupTicketStatuses,
  groupTicketSectionRows as rowsOf,
  groupTicketsView,
  chatContextTickets,
  reviewOpenTicketKeys,
  ticketReviewStage,
  ticketChipView,
  ticketLink,
  ticketMoveDecisionsOf,
  ticketMoveField,
  ticketMoveFields,
} from './groupTickets'
import { groupTicketsOnlyMine, withGroupTicketsOnlyMine } from './groupTickets'
import type { GroupTicketTab } from './groupTicketTabTypes'
import { ticketRunIndex } from './ticketRunState'
import type {
  GroupTicket,
  GroupTicketList,
  GroupTicketSection,
  GroupTicketsState,
} from './groupTicketTypes'

const ticket = (key: string, over: Partial<GroupTicket> = {}): GroupTicket => ({
  key,
  summary: `Summary of ${key}`,
  url: `https://acme.atlassian.net/browse/${key}`,
  canTake: false,
  chatOpen: false,
  reviewOpen: false,
  suggestedReferenceKeys: [],
  ...over,
})

const NOT_READ: GroupTicketSection = { list: undefined, readError: null, loadingMore: false }

const TABS: GroupTicketTab[] = [
  {
    id: 'pending',
    name: 'Pending',
    statuses: ['To Do'],
    sprint: 'open',
    yours: ['take', 'discuss'],
    others: ['take', 'discuss'],
  },
  {
    id: 'review',
    name: 'In review',
    statuses: ['In Review'],
    sprint: 'open',
    yours: ['replies', 'approve-and-merge', 'discuss'],
    others: ['review', 'discuss'],
  },
]

const state = (over: Partial<GroupTicketsState> = {}): GroupTicketsState => ({
  mine: NOT_READ,
  tabs: { tabs: TABS, custom: true, readError: null },
  tab: undefined,
  byTab: {},
  tabCounts: {},
  onlyMine: false,
  search: { ...NOT_READ, query: '' },
  starting: undefined,
  startError: null,
  picked: [],
  references: '',
  referencesRead: {},
  referencesRemoved: [],
  reviewing: {},
  offers: {},
  offerError: null,
  ...over,
})

describe('a ticket’s link', () => {
  it('keeps http and https links', () => {
    expect(ticketLink('https://acme.atlassian.net/browse/ENG-7')).toBe(
      'https://acme.atlassian.net/browse/ENG-7',
    )
    expect(ticketLink('http://jira.local/browse/ENG-7')).toBe('http://jira.local/browse/ENG-7')
  })

  it.each([['javascript:alert(1)'], ['data:text/html,x'], ['not a link'], [''], [undefined]])(
    'refuses %s',
    (url) => {
      expect(ticketLink(url)).toBeUndefined()
    },
  )
})

describe('a ticket’s chip', () => {
  it('says the key and the status, with the title in its hint', () => {
    expect(
      ticketChipView({
        key: 'ENG-7',
        status: 'In Progress',
        title: 'Fix rounding',
        url: 'https://acme.atlassian.net/browse/ENG-7',
      }),
    ).toEqual({
      key: 'ENG-7',
      provider: 'jira',
      status: 'In Progress',
      url: 'https://acme.atlassian.net/browse/ENG-7',
      label: 'ENG-7 · In Progress',
      hint: 'Fix rounding — Open in Jira',
    })
  })

  it('says the key alone when the status is not known', () => {
    expect(ticketChipView({ key: 'ENG-7' })).toEqual({
      key: 'ENG-7',
      provider: 'jira',
      label: 'ENG-7',
      hint: 'ENG-7',
    })
  })

  it('reads an Azure DevOps work item from its link, opening it there', () => {
    expect(
      ticketChipView({
        key: '4241',
        status: 'Active',
        statusCategory: 'indeterminate',
        title: 'Fix rounding',
        url: 'https://dev.azure.com/acme/Web/_workitems/edit/4241',
      }),
    ).toEqual({
      key: '4241',
      provider: 'azure-devops',
      status: 'Active',
      statusTone: 'progress',
      url: 'https://dev.azure.com/acme/Web/_workitems/edit/4241',
      label: '4241 · Active',
      hint: 'Fix rounding — Open in Azure DevOps',
    })
  })

  it('takes the provider it is given over its link, and a known one only', () => {
    const url = 'https://tickets.example.com/4241'
    expect(ticketChipView({ key: '4241', url, provider: 'azure-devops' }).provider).toBe(
      'azure-devops',
    )
    expect(ticketChipView({ key: '4241', url, provider: 'linear' }).provider).toBe('jira')
    expect(
      ticketChipView({
        key: '4241',
        provider: 'jira',
        url: 'https://dev.azure.com/acme/_workitems/edit/4241',
      }).provider,
    ).toBe('jira')
  })

  it('opens nothing for a link that is not a web page', () => {
    const chip = ticketChipView({ key: 'ENG-7', title: 'Fix', url: 'javascript:alert(1)' })
    expect(chip.url).toBeUndefined()
    expect(chip.hint).toBe('Fix')
  })
})

describe('a group story’s tickets', () => {
  const jira = { provider: 'jira', externalId: 'ENG-7', title: 'Fix', url: 'https://j.example/7' }

  const azure = {
    provider: 'azure-devops',
    externalId: 'acme/4241',
    title: 'Fix',
    url: 'https://dev.azure.com/acme/Web/_workitems/edit/4241',
  }
  const ios = {
    provider: 'azure-devops',
    externalId: 'acme/4242',
    url: 'https://dev.azure.com/acme/Web/_workitems/edit/4242',
  }

  it('are its Jira and Azure DevOps links, in the order linked, whatever else it is linked to', () => {
    const github = { provider: 'github', externalId: '45' }
    expect(groupStoryTicketRefs({ externalIds: [github, jira] })).toEqual([jira])
    expect(groupStoryTicketRefs({ externalIds: [azure, github, ios] })).toEqual([azure, ios])
    expect(groupStoryTicketRefs({ externalIds: [github] })).toEqual([])
    expect(groupStoryTicketRefs({ externalIds: [] })).toEqual([])
    expect(groupStoryTicketRefs({})).toEqual([])
  })

  it('take their status from the sprint list', () => {
    expect(
      groupStoryTicketChips({ externalIds: [jira] }, { 'ENG-7': 'In Review', 'ENG-8': 'To Do' }),
    ).toMatchObject([{ key: 'ENG-7', status: 'In Review', label: 'ENG-7 · In Review' }])
  })

  it('show the key alone for a ticket outside the sprint list', () => {
    expect(groupStoryTicketChips({ externalIds: [jira] }, {})).toMatchObject([{ label: 'ENG-7' }])
  })

  it('are no chip with no ticket', () => {
    expect(groupStoryTicketChips({}, { 'ENG-7': 'To Do' })).toEqual([])
  })

  it('give every ticket taken together its own chip, each with its own status', () => {
    expect(
      groupStoryTicketChips({ externalIds: [azure, ios] }, { '4241': 'Active' }).map(
        (chip) => chip.label,
      ),
    ).toEqual(['4241 · Active', '4242'])
  })

  it('read an Azure DevOps work item by its number, its status by that number', () => {
    expect(groupStoryTicketChips({ externalIds: [azure] }, { '4241': 'Active' })).toEqual([
      {
        key: '4241',
        provider: 'azure-devops',
        status: 'Active',
        url: azure.url,
        label: '4241 · Active',
        hint: 'Fix — Open in Azure DevOps',
      },
    ])
  })
})

describe('the sprint’s statuses', () => {
  it('are by key, leaving out a ticket with none', () => {
    expect(groupTicketStatuses([ticket('A-1', { status: 'To Do' }), ticket('A-2')])).toEqual({
      'A-1': 'To Do',
    })
    expect(groupTicketStatuses(undefined)).toEqual({})
  })
})

const read = (tickets: GroupTicket[], over: Partial<GroupTicketList> = {}): GroupTicketSection => ({
  list: { connected: true, reviewOfferCount: 0, tickets, ...over },
  readError: null,
  loadingMore: false,
})

const shown = (s: GroupTicketsState, now?: number) => {
  const view = groupTicketsView(s, now)
  if (view.kind !== 'tickets') throw new Error(view.kind)
  return view
}

const keys = (rows: readonly { key: string }[]) => rows.map((r) => r.key)

describe('the Tickets tab', () => {
  it('waits for the tabs, and says why when they could not be read', () => {
    const unread = { tabs: undefined, custom: false, readError: null }
    expect(groupTicketsView(state({ tabs: unread }))).toEqual({ kind: 'loading' })
    expect(groupTicketsView(state({ tabs: { ...unread, readError: 'down' } }))).toEqual({
      kind: 'failed',
      error: 'down',
    })
  })

  it('says the group has no ticket connection', () => {
    const none: GroupTicketSection = {
      list: { connected: false, reviewOfferCount: 0, tickets: [] },
      readError: null,
      loadingMore: false,
    }
    expect(groupTicketsView(state({ byTab: { pending: none } }))).toEqual({ kind: 'not-connected' })
  })

  it('shows the tabs with their counts, on the first tab until one is picked', () => {
    const view = shown(state({ tabCounts: { pending: 4, review: 2 } }))
    expect(view.tabs).toEqual([
      { id: 'pending', label: 'Pending', count: 4 },
      { id: 'review', label: 'In review', count: 2 },
    ])
    expect(view.tab).toBe('pending')
    expect(shown(state({ tab: 'review' })).tab).toBe('review')
    expect(shown(state({ tab: 'gone' })).tab).toBe('pending')
  })

  it('is loading while the tab on screen is unread', () => {
    const view = shown(state())
    expect(view.mine.loading).toBe(true)
    expect(rowsOf(view.mine)).toEqual([])
    expect(rowsOf(view.others)).toEqual([])
  })

  it('splits the tab into the person’s tickets and everyone else’s, in board order', () => {
    const view = shown(
      state({
        byTab: {
          pending: read([
            ticket('A-1', { mine: false }),
            ticket('A-2', { mine: true }),
            ticket('A-3', { mine: true }),
          ]),
        },
      }),
    )
    expect(view.mine.loading).toBe(false)
    expect(keys(rowsOf(view.mine))).toEqual(['A-2', 'A-3'])
    expect(keys(rowsOf(view.others))).toEqual(['A-1'])
    expect(view.mine.line).toBe('2 tickets')
  })

  it('shows a tab read before at once when it is picked again', () => {
    const view = shown(
      state({
        tab: 'review',
        byTab: { pending: read([ticket('A-1')]), review: read([ticket('R-1')]) },
      }),
    )
    expect(keys(rowsOf(view.others))).toEqual(['R-1'])
  })

  it('gives each row its tab’s actions for its side', () => {
    const view = shown(
      state({
        tab: 'review',
        byTab: {
          review: read([
            ticket('R-1', { mine: true, reviewOpen: true }),
            ticket('R-2', { mine: false, reviewOpen: true }),
          ]),
        },
      }),
    )
    expect(rowsOf(view.mine)[0]?.actions).toEqual(['replies', 'approve-and-merge', 'discuss'])
    expect(rowsOf(view.others)[0]?.actions).toEqual(['review', 'discuss'])
  })

  it('shows replies on the person’s rows of a tab that shows them', () => {
    const NOW = Date.parse('2026-11-19T12:00:00Z')
    const view = shown(
      state({
        tab: 'review',
        byTab: {
          review: read([
            ticket('R-1', {
              mine: true,
              replies: { slack: 2, github: 1, latest: '2026-11-19T11:00:00Z' },
            }),
          ]),
        },
      }),
      NOW,
    )
    expect(rowsOf(view.mine)[0]?.replies).toEqual({
      line: '2 Slack replies · 1 GitHub comment',
      when: '1 hour ago',
      none: false,
    })
  })

  it('shows no replies where the tab does not offer them', () => {
    const view = shown(
      state({
        byTab: { pending: read([ticket('A-1', { mine: true, replies: { slack: 1, github: 0 } })]) },
      }),
    )
    expect(rowsOf(view.mine)[0]).not.toHaveProperty('replies')
  })

  it("says whether the tabs show only the person's own tickets", () => {
    expect(shown(state()).onlyMine).toBe(false)
    expect(shown(state({ onlyMine: true })).onlyMine).toBe(true)
  })

  it('says once that a tab holds nothing, and each side that has none', () => {
    const empty = shown(state({ byTab: { pending: read([]) } }))
    expect(empty.emptyLine).toBe('No tickets in this tab.')
    expect(empty.mine.emptyLine).toBeUndefined()
    expect(empty.others.emptyLine).toBeUndefined()
    const onlyMine = shown(state({ byTab: { pending: read([ticket('A-1', { mine: true })]) } }))
    expect(onlyMine.emptyLine).toBeUndefined()
    expect(onlyMine.others.emptyLine).toBe('Nobody else has one here.')
    const onlyOthers = shown(state({ byTab: { pending: read([ticket('A-1')]) } }))
    expect(onlyOthers.mine.emptyLine).toBe('None of yours here.')
  })

  it('says why the tab could not be read, once, and keeps what it showed', () => {
    const view = shown(
      state({ byTab: { pending: { ...read([ticket('A-1')]), readError: 'Jira is down' } } }),
    )
    expect(view.readError).toBe('Jira is down')
    expect(keys(rowsOf(view.others))).toEqual(['A-1'])
    expect(view.mine.readError).toBeUndefined()
  })

  it('offers more only while Jira has more of the tab, and says it is reading', () => {
    const more = { ...read([ticket('A-1')], { nextPageToken: 'p2' }), loadingMore: true }
    const view = shown(state({ byTab: { pending: more } }))
    expect(view.canLoadMore).toBe(true)
    expect(view.loadingMore).toBe(true)
    expect(shown(state({ byTab: { pending: read([]) } })).canLoadMore).toBe(false)
  })
})

describe('the next ticket', () => {
  it('is the person’s ticket Jira names, when the tab lets them take it', () => {
    const view = shown(
      state({
        byTab: {
          pending: read(
            [ticket('A-1', { mine: true }), ticket('A-2', { mine: true, canTake: true })],
            { nextTicketKey: 'A-2' },
          ),
        },
      }),
    )
    expect(view.next?.key).toBe('A-2')
    expect(keys(rowsOf(view.mine))).toEqual(['A-1'])
  })

  it('is none for a ticket that cannot be taken, or in a tab that offers no Take', () => {
    const named = (canTake: boolean, tab?: string) =>
      shown(
        state({
          ...(tab ? { tab } : {}),
          byTab: {
            [tab ?? 'pending']: read([ticket('A-1', { mine: true, canTake })], {
              nextTicketKey: 'A-1',
            }),
          },
        }),
      ).next
    expect(named(false)).toBeUndefined()
    expect(named(true, 'review')).toBeUndefined()
    expect(named(true)).toBeDefined()
  })

  it('says nothing of an empty side when the next ticket is all there is', () => {
    const view = shown(
      state({
        byTab: {
          pending: read([ticket('A-1', { mine: true, canTake: true })], { nextTicketKey: 'A-1' }),
        },
      }),
    )
    expect(view.mine.emptyLine).toBeUndefined()
  })
})

describe('a ticket’s row', () => {
  const rowOf = (t: GroupTicket, over: Partial<GroupTicketsState> = {}) =>
    rowsOf(shown(state({ byTab: { pending: read([t]) }, ...over })).others)[0]!

  it('carries its chip, priority and summary, and says a press opens it', () => {
    const row = rowOf(ticket('A-1', { priority: 'High', status: 'To Do' }))
    expect(row.chip.label).toBe('A-1 · To Do')
    expect(row.priority).toBe('High')
    expect(row.summary).toBe('Summary of A-1')
    expect(row.hint).toBe('Open A-1')
  })

  it('marks each row with the group’s ticket system, Jira when the list names none', () => {
    expect(rowOf(ticket('A-1')).chip.provider).toBe('jira')
    const item = ticket('4241', { url: 'https://tickets.example.com/4241', status: 'Active' })
    const azure = rowsOf(
      shown(state({ byTab: { pending: read([item], { provider: 'azure-devops' }) } })).others,
    )[0]!
    expect(azure.chip).toMatchObject({
      key: '4241',
      provider: 'azure-devops',
      label: '4241 · Active',
      hint: 'Summary of 4241 — Open in Azure DevOps',
    })
  })

  it('offers Take only on a ticket that can be taken', () => {
    expect(rowOf(ticket('A-1', { canTake: true })).actions).toEqual(['take', 'discuss'])
    expect(rowOf(ticket('A-1')).actions).toEqual(['discuss'])
  })

  it('says it has work, a chat and a review, each on its own', () => {
    const row = rowOf(
      ticket('A-1', {
        groupStory: { id: 'g1', title: 'Sign in' },
        chatOpen: true,
        reviewOpen: true,
      }),
    )
    expect(row.work).toEqual({ id: 'g1', title: 'Sign in' })
    expect([row.chatOpen, row.reviewOpen]).toEqual([true, true])
  })

  it('marks what is starting, and a round starting, on its own ticket alone', () => {
    const view = shown(
      state({
        byTab: { pending: read([ticket('A-1'), ticket('A-2')]) },
        starting: { key: 'A-1', action: 'discuss' },
        reviewing: { 'A-2': { step: 'starting' } },
      }),
    )
    const [a1, a2] = rowsOf(view.others)
    expect(a1?.starting).toBe('discuss')
    expect(a2?.starting).toBeUndefined()
    expect(a2?.reviewing).toBeDefined()
    expect(view.starting).toBe(true)
  })

  it('marks every ticket taken together while they start', () => {
    const view = shown(
      state({
        byTab: { pending: read([ticket('A-1'), ticket('A-2'), ticket('A-3')]) },
        starting: { key: 'A-1', action: 'plan', alsoKeys: ['A-3'] },
      }),
    )
    expect(rowsOf(view.others).map((r) => r.starting)).toEqual(['plan', undefined, 'plan'])
  })

  it('lets only a ticket that can be taken be picked, saying which are', () => {
    const view = shown(
      state({
        byTab: {
          pending: read([
            ticket('A-1', { canTake: true }),
            ticket('A-2', { canTake: true }),
            ticket('A-3'),
          ]),
        },
        picked: ['A-2'],
      }),
    )
    expect(rowsOf(view.others).map((r) => r.picked)).toEqual([false, true, undefined])
  })

  it('offers taking the picked tickets together, and nothing while none is picked', () => {
    const tickets = [ticket('A-1', { canTake: true }), ticket('A-2', { canTake: true })]
    expect(shown(state({ byTab: { pending: read(tickets) } }))).not.toHaveProperty('together')
    const view = shown(
      state({ byTab: { pending: read(tickets) }, picked: ['A-1', 'A-2'], references: 'a-' }),
    )
    expect(view.together).toMatchObject({
      keys: ['A-1', 'A-2'],
      canTake: true,
      references: { text: 'a-', suggestions: [] },
    })
  })

  it('suggests reference tickets from every list read, the search too', () => {
    const view = shown(
      state({
        byTab: { pending: read([ticket('A-1', { canTake: true })]) },
        search: { ...read([ticket('S-9', { summary: 'Widget spec' })]), query: 'widget' },
        picked: ['A-1', 'A-2'],
        references: 'spec',
      }),
    )
    expect(view.together?.references.suggestions).toEqual(['S-9'])
  })

  it('says why a chat did not open', () => {
    expect(shown(state({ startError: 'No agent' })).startError).toBe('No agent')
  })
})

describe('a search', () => {
  const searching = (over: Partial<GroupTicketsState['search']>) =>
    state({ search: { ...NOT_READ, query: 'code', ...over } })

  it('is absent with nothing typed', () => {
    expect(shown(state()).search).toBeUndefined()
  })

  it('is being read until it answers', () => {
    expect(shown(searching({})).search?.loading).toBe(true)
  })

  it('gives each row the actions of the tab it falls in, and Discuss alone in none', () => {
    const view = shown(
      searching(
        read([ticket('R-1', { tabId: 'review', mine: false }), ticket('X-1', { canTake: true })]),
      ),
    )
    expect(rowsOf(view.search!).map((r) => r.actions)).toEqual([['review', 'discuss'], ['discuss']])
  })

  it('says so when nothing matches, in the person’s own words', () => {
    expect(shown(searching(read([]))).search?.emptyLine).toBe('No ticket matches “code”.')
  })

  it('says why it failed, and can read more of a long answer', () => {
    expect(shown(searching({ readError: 'down' })).search?.readError).toBe('down')
    expect(
      shown(searching(read([ticket('A-1')], { nextPageToken: 'p2' }))).search?.canLoadMore,
    ).toBe(true)
  })
})

describe('the move on a launch card', () => {
  const offered = {
    ticketKey: 'ENG-7',
    ticketTitle: 'Fix rounding',
    ticketUrl: 'https://j.example/ENG-7',
    ticketStatus: 'To Do',
    change: 'ENG-7 → In Progress',
    transitionId: '31',
    toStatus: 'In Progress',
  }

  it('is nothing for a story with no ticket', () => {
    expect(ticketMoveField(undefined)).toBeUndefined()
  })

  it('offers the change, with the ticket as it stands', () => {
    expect(ticketMoveField(offered)).toMatchObject({
      kind: 'offer',
      title: 'Fix rounding',
      change: 'ENG-7 → In Progress',
      decision: { ticketKey: 'ENG-7', transitionId: '31' },
      chip: { label: 'ENG-7 · To Do', url: 'https://j.example/ENG-7' },
    })
  })

  it('says why when there is no move, and offers no tick box', () => {
    expect(
      ticketMoveField({
        ticketKey: 'ENG-7',
        unavailable: 'Jira is read-only here, so the ticket stays as it is.',
      }),
    ).toMatchObject({
      kind: 'unavailable',
      text: 'Jira is read-only here, so the ticket stays as it is.',
      chip: { label: 'ENG-7' },
    })
  })

  it('never offers a move that also says it is unavailable', () => {
    expect(ticketMoveField({ ...offered, unavailable: 'Not now.' })?.kind).toBe('unavailable')
  })

  it.each([
    [{ ticketKey: 'ENG-7' }],
    [{ ticketKey: 'ENG-7', change: 'x' }],
    [{ ticketKey: 'ENG-7', transitionId: '1' }],
  ])('draws nothing with neither a whole move nor a reason: %j', (move) => {
    expect(ticketMoveField(move)).toBeUndefined()
  })

  it('keeps the ticket each field is for', () => {
    expect(ticketMoveField(offered)?.ticketKey).toBe('ENG-7')
    expect(ticketMoveField({ ticketKey: 'A-1', unavailable: 'No.' })?.ticketKey).toBe('A-1')
  })
})

describe('the moves on a launch card', () => {
  const offer = (ticketKey: string, transitionId: string) => ({
    ticketKey,
    change: `${ticketKey} → In Progress`,
    transitionId,
  })

  it('draws a field for every ticket with a move or a reason, in order', () => {
    const fields = ticketMoveFields([
      offer('4638', '31'),
      { ticketKey: '4640' },
      { ticketKey: '4639', unavailable: 'Read-only.' },
    ])
    expect(fields.map((field) => [field.ticketKey, field.kind])).toEqual([
      ['4638', 'offer'],
      ['4639', 'unavailable'],
    ])
  })

  it('is no field for a story with no ticket', () => {
    expect(ticketMoveFields(undefined)).toEqual([])
    expect(ticketMoveFields([])).toEqual([])
  })

  it('sends every offered move still ticked, ticked unless untouched', () => {
    const fields = ticketMoveFields([
      offer('4638', '31'),
      offer('4639', '41'),
      { ticketKey: '4640', unavailable: 'No.' },
    ])
    expect(ticketMoveDecisionsOf(fields, {})).toEqual([
      { ticketKey: '4638', transitionId: '31' },
      { ticketKey: '4639', transitionId: '41' },
    ])
    expect(ticketMoveDecisionsOf(fields, { '4638': true })).toEqual([
      { ticketKey: '4639', transitionId: '41' },
    ])
    expect(ticketMoveDecisionsOf(fields, { '4638': true, '4639': true })).toEqual([])
  })
})

describe('what a started run says of its tickets', () => {
  it('leaves a run with no ticket as it is', () => {
    expect(groupRunStartedWords({ message: 'Started.' })).toEqual({ message: 'Started.' })
    expect(groupRunStartedWords({ message: 'Started.', ticketMoves: [] })).toEqual({
      message: 'Started.',
    })
  })

  it('leaves a moved ticket in the sentence', () => {
    expect(
      groupRunStartedWords({
        message: 'Started. ENG-7 moved to In Progress.',
        ticketMoves: [{ ticketKey: 'ENG-7', moved: true, message: 'ENG-7 moved to In Progress.' }],
      }),
    ).toEqual({ message: 'Started. ENG-7 moved to In Progress.' })
  })

  it('lifts a move that failed out of the sentence, said once', () => {
    expect(
      groupRunStartedWords({
        message: 'Started. ENG-7 was not moved: gone. The run carries on.',
        ticketMoves: [
          {
            ticketKey: 'ENG-7',
            moved: false,
            message: 'ENG-7 was not moved: gone. The run carries on.',
          },
        ],
      }),
    ).toEqual({
      message: 'Started.',
      notMoved: ['ENG-7 was not moved: gone. The run carries on.'],
    })
  })

  it('lifts out every failed move, keeping the moved ones in the sentence', () => {
    expect(
      groupRunStartedWords({
        message: 'Started. 4638 was not moved: no. 4639 moved to Active.',
        ticketMoves: [
          { ticketKey: '4638', moved: false, message: '4638 was not moved: no.' },
          { ticketKey: '4639', moved: true, message: '4639 moved to Active.' },
        ],
      }),
    ).toEqual({ message: 'Started. 4639 moved to Active.', notMoved: ['4638 was not moved: no.'] })
  })

  it('still shows a failed move the sentence does not say', () => {
    expect(
      groupRunStartedWords({
        message: 'Started.',
        ticketMoves: [{ ticketKey: 'ENG-7', moved: false, message: 'Not moved.' }],
      }),
    ).toEqual({ message: 'Started.', notMoved: ['Not moved.'] })
  })
})

describe('chatContextTickets', () => {
  const ref = (key: string) => ({
    provider: 'jira',
    externalId: key,
    url: `https://acme.atlassian.net/browse/${key}`,
  })

  it('reads the ticket a ticket’s chat keeps', () => {
    expect(chatContextTickets({ metadata: { ticket: ref('ENG-1') } })).toEqual([
      ticketChipView({ key: 'ENG-1', url: ref('ENG-1').url }),
    ])
  })

  it('reads the ticket of the group story a chat’s story is a part of', () => {
    const memberships = [{ title: 'Faster', externalIds: [ref('ENG-2')] }]
    expect(chatContextTickets({ memberships })).toEqual([
      ticketChipView({ key: 'ENG-2', title: 'Faster', url: ref('ENG-2').url }),
    ])
  })

  it('puts the chat’s own first and shows a ticket once', () => {
    const memberships = [
      { title: 'A', externalIds: [ref('ENG-1')] },
      { title: 'B', externalIds: [ref('ENG-2')] },
    ]
    const keys = chatContextTickets({ metadata: { ticket: ref('ENG-1') }, memberships })
    expect(keys.map((t) => t.key)).toEqual(['ENG-1', 'ENG-2'])
  })

  it('reads an Azure DevOps ticket by its work item number, each once', () => {
    const azure = {
      provider: 'azure-devops',
      externalId: 'acme/4241',
      url: 'https://dev.azure.com/acme/Web/_workitems/edit/4241',
    }
    const chips = chatContextTickets({
      metadata: { ticket: azure },
      memberships: [{ title: 'Faster', externalIds: [azure] }],
    })
    expect(chips).toEqual([
      ticketChipView({ key: '4241', provider: 'azure-devops', url: azure.url }),
    ])
    expect(chips[0]?.hint).toBe('4241 — Open in Azure DevOps')
  })

  it('reads every ticket of a group story taking several, each once', () => {
    const memberships = [{ title: 'Widget', externalIds: [ref('ENG-2'), ref('ENG-3')] }]
    const keys = chatContextTickets({ metadata: { ticket: ref('ENG-2') }, memberships })
    expect(keys.map((t) => t.key)).toEqual(['ENG-2', 'ENG-3'])
  })

  it('leaves out a group story with no ticket', () => {
    const memberships = [
      { title: 'A' },
      { title: 'B', externalIds: [{ provider: 'github', externalId: '45' }] },
    ]
    expect(chatContextTickets({ memberships })).toEqual([])
  })

  it.each([
    ['nothing', undefined],
    ['no ticket', {}],
    ['a ticket of another shape', { ticket: 'ENG-1' }],
    ['a ticket with no key', { ticket: { provider: 'jira' } }],
  ])('reads none from metadata holding %s', (_name, metadata) => {
    expect(chatContextTickets({ metadata })).toEqual([])
  })

  it('opens nothing for a link that is no web page', () => {
    const ticket = { ...ref('ENG-1'), url: 'javascript:alert(1)' }
    expect(chatContextTickets({ metadata: { ticket } })[0]?.url).toBeUndefined()
  })
})

describe('ticketChipView — the status lozenge', () => {
  it('colours the status by its Jira category', () => {
    expect(
      ticketChipView({ key: 'ENG-1', status: 'In Review', statusCategory: 'indeterminate' })
        .statusTone,
    ).toBe('progress')
    expect(
      ticketChipView({ key: 'ENG-1', status: 'Done', statusCategory: 'done' }).statusTone,
    ).toBe('done')
  })

  it.each([
    ['no category', { key: 'ENG-1', status: 'Triage' }],
    ['a category Jira does not name', { key: 'ENG-1', status: 'Triage', statusCategory: 'other' }],
    ['no status to colour', { key: 'ENG-1', statusCategory: 'done' }],
  ])('keeps the chip as it was with %s', (_name, ticket) => {
    expect(ticketChipView(ticket)).not.toHaveProperty('statusTone')
  })
})

describe('updates from Slack on the Tickets tab', () => {
  const NOW = Date.parse('2026-11-17T12:00:00.000Z')
  const offer = {
    id: 'o1',
    kind: 'first-round' as const,
    author: 'Ana',
    postedAt: '2026-11-17T11:00:00.000Z',
    permalink: 'https://acme.slack.com/archives/C1/p1763380000123456',
    state: 'new' as const,
    files: 0,
  }

  it('marks the row an update waits on, and counts them across the group', () => {
    const view = shown(
      state({
        byTab: {
          pending: read([ticket('A-1', { reviewOffer: offer }), ticket('A-2')], {
            reviewOfferCount: 3,
          }),
        },
      }),
      NOW,
    )
    expect(view.offerCount).toBe(3)
    const [a1, a2] = rowsOf(view.others)
    expect(a1?.offer).toEqual({
      id: 'o1',
      kind: 'first-round',
      author: 'Ana',
      label: 'Update from Ana',
      when: '1 hour ago',
      permalink: offer.permalink,
      dismissed: false,
    })
    expect(a2?.offer).toBeUndefined()
  })

  it('counts none until the tab is read, and says why a dismiss failed', () => {
    const view = shown(state({ offerError: 'Gone already.' }))
    expect(view.offerCount).toBe(0)
    expect(view.offerError).toBe('Gone already.')
  })
})

describe('everyone else’s tickets under review', () => {
  const NOW = Date.parse('2026-11-19T12:00:00.000Z')
  const reply = (
    id: string,
    postedAt: string,
    over: Partial<NonNullable<GroupTicket['reviewOffer']>> = {},
  ): NonNullable<GroupTicket['reviewOffer']> => ({
    id,
    kind: 'next-round',
    author: 'Aashan',
    postedAt,
    permalink: `https://acme.slack.com/archives/C1/p${id}`,
    state: 'new',
    files: 0,
    ...over,
  })
  const othersOf = (tickets: GroupTicket[], tab = 'pending', commits = {}) =>
    groupTicketsView(state({ tab, byTab: { [tab]: read(tickets) } }), NOW, commits)

  const others = (...args: Parameters<typeof othersOf>) => {
    const view = othersOf(...args)
    if (view.kind !== 'tickets') throw new Error(view.kind)
    return view.others
  }

  it('stand apart above the rest in any tab: Reviewing, then To review', () => {
    for (const tab of ['pending', 'review']) {
      const side = others([ticket('A-1'), ticket('A-2', { reviewOpen: true }), ticket('A-3')], tab)
      expect(side.groups.map((g) => [g.id, g.heading, keys(g.rows)])).toEqual([
        ['reviewing', 'Reviewing', ['A-2']],
        ['to-review', 'To review', ['A-1', 'A-3']],
      ])
      expect(side.line).toBe('3 tickets')
    }
  })

  it('put the ones with a reply waiting first, the newest reply first', () => {
    const side = others([
      ticket('A-1', { reviewOpen: true }),
      ticket('A-2', { reviewOpen: true, reviewOffer: reply('1', '2026-11-19T09:00:00.000Z') }),
      ticket('A-3', {
        reviewOpen: true,
        reviewOffer: reply('2', '2026-11-19T11:00:00.000Z', { state: 'dismissed' }),
      }),
      ticket('A-4', { reviewOpen: true, reviewOffer: reply('3', '2026-11-19T11:30:00.000Z') }),
      ticket('A-5', {
        reviewOpen: true,
        reviewOffer: reply('4', '2026-11-19T11:45:00.000Z', { kind: 'first-round' }),
      }),
    ])
    expect(keys(side.groups[0]!.rows)).toEqual(['A-4', 'A-2', 'A-1', 'A-3', 'A-5'])
  })

  it('leave the list as it was, with no heading, while nothing is under review', () => {
    const side = others([ticket('A-1'), ticket('A-2')])
    expect(side.groups).toEqual([{ id: 'all', rows: expect.any(Array) }])
    expect(keys(rowsOf(side))).toEqual(['A-1', 'A-2'])
  })

  it('show no empty group', () => {
    expect(others([ticket('A-1', { reviewOpen: true })]).groups.map((g) => g.id)).toEqual([
      'reviewing',
    ])
    expect(others([]).groups).toEqual([])
  })

  it('leave the person’s own tickets and a search in one list', () => {
    const view = groupTicketsView(
      state({
        byTab: { pending: read([ticket('A-1', { mine: true, reviewOpen: true })]) },
        search: { ...read([ticket('S-1', { reviewOpen: true }), ticket('S-2')]), query: 's' },
      }),
      NOW,
    )
    if (view.kind !== 'tickets') throw new Error(view.kind)
    expect(view.mine.groups.map((g) => g.id)).toEqual(['all'])
    expect(view.search!.groups.map((g) => g.id)).toEqual(['all'])
  })

  it('say who replied and when, with what was pushed since the round when known', () => {
    const side = others(
      [
        ticket('A-1', { reviewOpen: true, reviewOffer: reply('1', '2026-11-19T11:00:00.000Z') }),
        ticket('A-2', { reviewOpen: true, reviewOffer: reply('2', '2026-11-19T11:00:00.000Z') }),
      ],
      'pending',
      {
        'A-1': { label: '3 new commits', tone: 'news' },
        'A-2': { label: 'No new commits', tone: 'quiet' },
      },
    )
    const [a1, a2] = side.groups[0]!.rows
    expect(a1!.reviewNews).toEqual({
      reply: 'Aashan replied · 1 hour ago',
      commits: { label: '3 new commits', tone: 'news' },
      line: 'Aashan replied · 1 hour ago · 3 new commits',
    })
    expect(a2!.reviewNews?.line).toBe('Aashan replied · 1 hour ago · No new commits')
  })

  it('say what was pushed without a reply only when something was, and nothing on a plain row', () => {
    const side = others(
      [
        ticket('A-1', { reviewOpen: true }),
        ticket('A-2', { reviewOpen: true }),
        ticket('A-3', { reviewOpen: true }),
        ticket('A-4', { reviewOpen: true }),
        ticket('A-5'),
      ],
      'pending',
      {
        'A-1': { label: '2 new commits', tone: 'news' },
        'A-2': { label: 'Rewritten since review', tone: 'warn' },
        'A-3': { label: 'No new commits', tone: 'quiet' },
        'A-5': { label: '1 new commit', tone: 'news' },
      },
    )
    const byKey = Object.fromEntries(rowsOf(side).map((r) => [r.key, r.reviewNews] as const))
    expect(byKey['A-1']).toEqual({
      commits: { label: '2 new commits', tone: 'news' },
      line: '2 new commits',
    })
    expect(byKey['A-2']?.line).toBe('Rewritten since review')
    expect(byKey['A-3']).toBeUndefined()
    expect(byKey['A-4']).toBeUndefined()
    expect(byKey['A-5']).toBeUndefined()
  })

  it('name someone for a reply with no author', () => {
    const side = others([
      ticket('A-1', {
        reviewOpen: true,
        reviewOffer: reply('1', '2026-11-19T11:00:00.000Z', { author: ' ' }),
      }),
    ])
    expect(rowsOf(side)[0]!.reviewNews?.reply).toBe('Someone replied · 1 hour ago')
  })
})

describe('a list’s rows', () => {
  it('are every group’s rows in order', () => {
    expect(
      rowsOf({
        groups: [
          { id: 'reviewing', heading: 'Reviewing', rows: [{ key: 'A' }, { key: 'B' }] },
          { id: 'to-review', heading: 'To review', rows: [{ key: 'C' }] },
        ],
      } as unknown as Parameters<typeof rowsOf>[0]).map((r) => r.key),
    ).toEqual(['A', 'B', 'C'])
  })
})

describe('the tickets whose commits since review are read', () => {
  it('are the ones under review on the tab on screen and in a search, each once', () => {
    expect(
      reviewOpenTicketKeys(
        state({
          tab: 'review',
          byTab: {
            pending: read([ticket('P-1', { reviewOpen: true })]),
            review: read([
              ticket('R-1', { reviewOpen: true }),
              ticket('R-2'),
              ticket('R-3', { reviewOpen: true, mine: true }),
            ]),
          },
          search: {
            ...read([ticket('R-1', { reviewOpen: true }), ticket('S-1', { reviewOpen: true })]),
            query: 'r',
          },
        }),
      ),
    ).toEqual(['R-1', 'R-3', 'S-1'])
    expect(
      reviewOpenTicketKeys(state({ tabs: { tabs: undefined, custom: false, readError: null } })),
    ).toEqual([])
  })
})

describe('the run working a ticket, on its row', () => {
  const reviewRun = {
    id: 'r1',
    scope: { kind: 'group', groupId: 'g1' },
    title: 'Review of P-1',
    status: 'parked',
    ticketReview: { groupId: 'g1', ticketKey: 'P-1', round: 1 },
    plan: { steps: [{ id: 'push-approval', name: 'Approve the push', kind: 'gate' }], loops: [] },
    loopCounts: {},
    ledger: [],
    park: { reason: 'gate', stepId: 'push-approval', message: 'm', parkedAt: 1 },
    startedAt: 1,
    updatedAt: 2,
  } as unknown as ProcessRun
  const runs = ticketRunIndex('g1', [reviewRun], [])

  it('says it on every row it works, in the tab and in the search, and on no other', () => {
    const view = shown(
      state({
        byTab: { pending: read([ticket('P-1', { mine: true }), ticket('P-2')]) },
        search: { ...read([ticket('P-1')]), query: 'p' },
      }),
    )
    const withRuns = groupTicketsView(
      state({
        byTab: { pending: read([ticket('P-1', { mine: true }), ticket('P-2')]) },
        search: { ...read([ticket('P-1')]), query: 'p' },
      }),
      1,
      {},
      runs,
    )
    if (withRuns.kind !== 'tickets') throw new Error(withRuns.kind)
    const mineRow = rowsOf(withRuns.mine).find((r) => r.key === 'P-1')
    expect(mineRow?.run).toMatchObject({
      label: 'Review run · Waiting for you: Approve the push',
      open: { kind: 'run', scope: { kind: 'group', groupId: 'g1' }, runId: 'r1' },
    })
    expect(rowsOf(withRuns.others).find((r) => r.key === 'P-2')).not.toHaveProperty('run')
    expect(rowsOf(withRuns.search!).find((r) => r.key === 'P-1')?.run?.asks).toBe(true)
    expect(rowsOf(view.mine).find((r) => r.key === 'P-1')).not.toHaveProperty('run')
  })
})

describe('everyone else’s tickets by where their review stands', () => {
  const NOW = Date.parse('2026-11-30T14:00:00.000Z')
  const RECORDED = '2026-11-30T12:48:14.012Z'
  const round = (
    over: Partial<NonNullable<GroupTicket['reviewRound']>> = {},
  ): NonNullable<GroupTicket['reviewRound']> => ({
    n: 1,
    verdict: 'approve-with-notes',
    recordedAt: RECORDED,
    merged: false,
    closed: false,
    ...over,
  })
  const reviewRun = (key: string, id: string, status: ProcessRun['status'], updatedAt = 1) =>
    ({
      id,
      scope: { kind: 'group', groupId: 'g1' },
      title: `Review of ${key}`,
      status,
      ticketReview: { groupId: 'g1', ticketKey: key, round: 1 },
      plan: { steps: [{ id: 'merge', name: 'Merge', kind: 'action' }], loops: [] },
      loopCounts: {},
      ledger: [],
      startedAt: 1,
      updatedAt,
    }) as unknown as ProcessRun
  const offer = (postedAt: string): NonNullable<GroupTicket['reviewOffer']> => ({
    id: 'o1',
    kind: 'next-round',
    author: 'Aashan',
    postedAt,
    permalink: 'https://acme.slack.com/archives/C1/p1',
    state: 'new',
    files: 0,
  })
  const others = (tickets: GroupTicket[], runs: readonly ProcessRun[] = []) => {
    const view = groupTicketsView(
      state({ tab: 'review', byTab: { review: read(tickets) } }),
      NOW,
      {},
      ticketRunIndex('g1', runs, []),
    )
    if (view.kind !== 'tickets') throw new Error(view.kind)
    return view.others
  }
  const groupsOf = (side: ReturnType<typeof others>) =>
    side.groups.map((g) => [g.id, g.heading, keys(g.rows)])

  it('are reviewing while a review run of theirs is current, with no review chat', () => {
    const side = others(
      [ticket('A-1'), ticket('A-2'), ticket('A-3')],
      [reviewRun('A-2', 'r2', 'parked'), reviewRun('A-3', 'r3', 'cancelled')],
    )
    expect(groupsOf(side)).toEqual([
      ['reviewing', 'Reviewing', ['A-2']],
      ['to-review', 'To review', ['A-1', 'A-3']],
    ])
  })

  it('are reviewing while the latest round asked for changes and the review is open', () => {
    const side = others([
      ticket('A-1', { reviewRound: round({ verdict: 'changes-requested' }) }),
      ticket('A-2', { reviewRound: round({ verdict: 'changes-requested', closed: true }) }),
    ])
    expect(groupsOf(side)).toEqual([
      ['reviewing', 'Reviewing', ['A-1']],
      ['to-review', 'To review', ['A-2']],
    ])
  })

  it('are reviewed once the latest round approved, last, after To review', () => {
    const side = others([
      ticket('A-1', { reviewRound: round({ verdict: 'approve', closed: true }) }),
      ticket('A-2'),
      ticket('A-3', { reviewOpen: true }),
      ticket('A-4', { reviewRound: round({ merged: true }) }),
    ])
    expect(groupsOf(side)).toEqual([
      ['reviewing', 'Reviewing', ['A-3']],
      ['to-review', 'To review', ['A-2']],
      ['reviewed', 'Reviewed', ['A-1', 'A-4']],
    ])
    expect(rowsOf(side).map((r) => [r.key, r.reviewStage])).toEqual([
      ['A-3', 'reviewing'],
      ['A-2', undefined],
      ['A-1', 'reviewed'],
      ['A-4', 'reviewed'],
    ])
  })

  it('split off the reviewed ones with nothing reviewing, and leave out an empty To review', () => {
    expect(groupsOf(others([ticket('A-1', { reviewRound: round() }), ticket('A-2')]))).toEqual([
      ['to-review', 'To review', ['A-2']],
      ['reviewed', 'Reviewed', ['A-1']],
    ])
    expect(groupsOf(others([ticket('A-1', { reviewRound: round() })]))).toEqual([
      ['reviewed', 'Reviewed', ['A-1']],
    ])
  })

  it('are reviewing again, not reviewed, while a new round works', () => {
    const side = others(
      [
        ticket('A-1', { reviewRound: round() }),
        ticket('A-2', { reviewRound: round(), reviewOpen: true }),
      ],
      [reviewRun('A-1', 'r1', 'running')],
    )
    expect(groupsOf(side)).toEqual([['reviewing', 'Reviewing', ['A-1', 'A-2']]])
  })

  it('go back to To review once an update came after the reviewed round, not before it', () => {
    const side = others([
      ticket('A-1', { reviewRound: round(), reviewOffer: offer('2026-11-30T13:00:00.000Z') }),
      ticket('A-2', { reviewRound: round(), reviewOffer: offer('2026-11-30T11:00:00.000Z') }),
      ticket('A-3', {
        reviewRound: round(),
        reviewOffer: { ...offer('2026-11-30T13:30:00.000Z'), state: 'dismissed' },
      }),
    ])
    expect(groupsOf(side)).toEqual([
      ['to-review', 'To review', ['A-1', 'A-3']],
      ['reviewed', 'Reviewed', ['A-2']],
    ])
  })

  it('stay one list while none is reviewing or reviewed', () => {
    expect(others([ticket('A-1'), ticket('A-2')]).groups.map((g) => g.id)).toEqual(['all'])
  })

  it('say the reviewed round on the row, opening the newest review run however it ended', () => {
    const side = others(
      [ticket('A-1', { reviewRound: round({ merged: true }) })],
      [reviewRun('A-1', 'r-new', 'succeeded', 9), reviewRun('A-1', 'r-old', 'succeeded', 5)],
    )
    expect(rowsOf(side)[0]!.run).toMatchObject({
      kind: 'review',
      name: 'Review',
      state: 'Round 1 · Approved with notes · merged',
      label: 'Review · Round 1 · Approved with notes · merged',
      asks: false,
      live: false,
      open: { kind: 'run', scope: { kind: 'group', groupId: 'g1' }, runId: 'r-new' },
    })
    expect(rowsOf(side)[0]!.run!.hint).toContain('1 hour ago')
  })

  it('open the review chat for a round reviewed with no run, and say no merge it has not had', () => {
    const side = others([ticket('A-1', { reviewRound: round({ n: 2, verdict: 'approve' }) })])
    expect(rowsOf(side)[0]!.run).toMatchObject({
      label: 'Review · Round 2 · Approved',
      open: { kind: 'review-chat', ticketKey: 'A-1' },
    })
  })

  it('say a newer review run that failed over the reviewed round', () => {
    const side = others(
      [ticket('A-1', { reviewRound: round() })],
      [reviewRun('A-1', 'r-failed', 'failed', 9)],
    )
    expect(rowsOf(side)[0]!.run).toMatchObject({
      name: 'Review run',
      open: { kind: 'run', runId: 'r-failed' },
    })
  })

  it('say no reviewed round on a row that is not reviewed', () => {
    const side = others([
      ticket('A-1', { reviewRound: round({ verdict: 'changes-requested' }) }),
      ticket('A-2', { reviewRound: round(), reviewOffer: offer('2026-11-30T13:00:00.000Z') }),
    ])
    expect(rowsOf(side).map((r) => r.run)).toEqual([undefined, undefined])
  })
})

describe('ticketReviewStage', () => {
  const ROUND = {
    n: 3,
    verdict: 'approve' as const,
    recordedAt: '2026-11-30T12:00:00.000Z',
    merged: true,
    closed: true,
  }
  const run = (status: ProcessRun['status']) =>
    ({ status, plan: { steps: [], loops: [] }, ledger: [] }) as unknown as ProcessRun

  it.each<[string, Parameters<typeof ticketReviewStage>[0], ProcessRun[], string | undefined]>([
    ['nothing of a review', { reviewOpen: false }, [], undefined],
    ['its review chat open', { reviewOpen: true }, [], 'reviewing'],
    ['a review run working', { reviewOpen: false }, [run('running')], 'reviewing'],
    [
      'only ended review runs',
      { reviewOpen: false },
      [run('succeeded'), run('cancelled')],
      undefined,
    ],
    ['an approved round', { reviewOpen: false, reviewRound: ROUND }, [], 'reviewed'],
    [
      'an approved round, reviewed again in a run',
      { reviewOpen: false, reviewRound: ROUND },
      [run('parked')],
      'reviewing',
    ],
    [
      'changes asked for, still open',
      { reviewOpen: false, reviewRound: { ...ROUND, verdict: 'changes-requested', closed: false } },
      [],
      'reviewing',
    ],
    [
      'changes asked for, then closed',
      { reviewOpen: false, reviewRound: { ...ROUND, verdict: 'changes-requested' } },
      [],
      undefined,
    ],
  ])('with %s', (_name, ticket, runs, stage) => {
    expect(ticketReviewStage(ticket, runs)).toBe(stage)
  })

  it('reads no runs as none', () => {
    expect(ticketReviewStage({ reviewOpen: false, reviewRound: ROUND })).toBe('reviewed')
  })
})

describe('the side of the Tickets tab remembered per group', () => {
  it("is everyone's until a group is switched to Mine, each group on its own", () => {
    expect(groupTicketsOnlyMine(undefined, 'osc')).toBe(false)
    const saved = withGroupTicketsOnlyMine(undefined, 'osc', true)
    expect(saved).toEqual({ osc: true })
    expect(groupTicketsOnlyMine(saved, 'osc')).toBe(true)
    expect(groupTicketsOnlyMine(saved, 'other')).toBe(false)
  })

  it('forgets a group switched back to All, keeping the others', () => {
    expect(withGroupTicketsOnlyMine({ osc: true, b: true }, 'osc', false)).toEqual({ b: true })
  })
})
