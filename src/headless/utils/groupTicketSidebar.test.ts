import { describe, expect, it } from 'vitest'
import { GROUP_TICKETS_TEXT } from './groupTicketConstants'
import {
  groupTicketPath,
  groupTicketRunPath,
  groupTicketSidebarView,
  groupTicketsPath,
} from './groupTicketSidebar'
import type { GroupTicketRow, GroupTicketSectionView, GroupTicketsView } from './groupTicketTypes'

const row = (key: string): GroupTicketRow => ({
  key,
  summary: `Summary of ${key}`,
  chip: { key, provider: 'jira', label: key, hint: key },
  chatOpen: false,
  reviewOpen: false,
  actions: [],
  hint: `Open ${key}`,
})

const section = (groups: GroupTicketSectionView['groups']): GroupTicketSectionView => ({
  groups,
  line: '',
  loading: false,
  canLoadMore: false,
  loadingMore: false,
})

const TABS = [
  { id: 'todo', label: 'To do', count: 3 },
  { id: 'review', label: 'In review', count: 4 },
]

const listed = (
  over: Partial<Extract<GroupTicketsView, { kind: 'tickets' }>> = {},
): GroupTicketsView => ({
  kind: 'tickets',
  tabs: TABS,
  tab: 'review',
  onlyMine: false,
  mine: section([{ id: 'all', rows: [row('ZNR-1'), row('ZNR-2')] }]),
  others: section([
    { id: 'reviewing', heading: GROUP_TICKETS_TEXT.reviewing, rows: [row('ZNR-804')] },
    { id: 'to-review', heading: GROUP_TICKETS_TEXT.toReview, rows: [row('ZNR-9')] },
    { id: 'reviewed', heading: GROUP_TICKETS_TEXT.reviewed, rows: [row('ZNR-7')] },
  ]),
  canLoadMore: false,
  loadingMore: false,
  starting: false,
  offerCount: 0,
  ...over,
})

const keysOf = (view: ReturnType<typeof groupTicketSidebarView>) =>
  view.kind === 'tickets'
    ? view.sections.map((s) => [
        s.heading,
        s.groups.map((g) => [g.heading, g.rows.map((r) => r.key)]),
      ])
    : view.line

describe('groupTicketSidebarView', () => {
  it('lists the tab’s tickets in the Tickets list’s sections, groups and order', () => {
    expect(keysOf(groupTicketSidebarView(listed()))).toEqual([
      [GROUP_TICKETS_TEXT.yours, [[undefined, ['ZNR-1', 'ZNR-2']]]],
      [
        GROUP_TICKETS_TEXT.othersShort,
        [
          [GROUP_TICKETS_TEXT.reviewing, ['ZNR-804']],
          [GROUP_TICKETS_TEXT.toReview, ['ZNR-9']],
          [GROUP_TICKETS_TEXT.reviewed, ['ZNR-7']],
        ],
      ],
    ])
  })

  it('puts the next ticket to take first among the person’s own', () => {
    const view = groupTicketSidebarView(listed({ next: row('ZNR-0') }))
    expect(keysOf(view)).toEqual([
      [GROUP_TICKETS_TEXT.yours, [[undefined, ['ZNR-0', 'ZNR-1', 'ZNR-2']]]],
      expect.anything(),
    ])
  })

  it('gives the next ticket a group of its own when the person has no other', () => {
    const view = groupTicketSidebarView(listed({ next: row('ZNR-0'), mine: section([]) }))
    expect(keysOf(view)).toEqual([
      [GROUP_TICKETS_TEXT.yours, [[undefined, ['ZNR-0']]]],
      expect.anything(),
    ])
  })

  it('leaves out a side with no rows', () => {
    const view = groupTicketSidebarView(listed({ others: section([]) }))
    expect(keysOf(view)).toEqual([[GROUP_TICKETS_TEXT.yours, [[undefined, ['ZNR-1', 'ZNR-2']]]]])
  })

  it('keeps the tabs and the tab on screen', () => {
    const view = groupTicketSidebarView(listed())
    expect(view.kind === 'tickets' && [view.tabs, view.tab]).toEqual([TABS, 'review'])
  })

  it('marks the open ticket’s row, whatever the key’s case', () => {
    const view = groupTicketSidebarView(listed(), 'znr-804')
    expect(view.kind === 'tickets' && view.active).toBe('ZNR-804')
  })

  it('marks the next ticket when it is the open one', () => {
    const view = groupTicketSidebarView(listed({ next: row('ZNR-0') }), 'ZNR-0')
    expect(view.kind === 'tickets' && view.active).toBe('ZNR-0')
  })

  it('marks nothing for a ticket the list does not hold, or none open', () => {
    const off = groupTicketSidebarView(listed(), 'ZNR-404')
    const none = groupTicketSidebarView(listed())
    expect(off.kind === 'tickets' && 'active' in off).toBe(false)
    expect(none.kind === 'tickets' && 'active' in none).toBe(false)
  })

  it('says a tab with nothing in it', () => {
    const view = groupTicketSidebarView(
      listed({ mine: section([]), others: section([]), emptyLine: 'No tickets in this tab.' }),
    )
    expect(view).toMatchObject({
      kind: 'tickets',
      sections: [],
      emptyLine: 'No tickets in this tab.',
    })
  })

  it('says why the tab could not be read, when it has no rows', () => {
    const view = groupTicketSidebarView(
      listed({ mine: section([]), others: section([]), readError: 'Jira answered 503.' }),
    )
    expect(view).toMatchObject({ kind: 'tickets', sections: [], emptyLine: 'Jira answered 503.' })
  })

  it('says loading while the tab’s first read is out', () => {
    const view = groupTicketSidebarView(
      listed({ mine: { ...section([]), loading: true }, others: section([]) }),
    )
    expect(view).toMatchObject({ kind: 'tickets', emptyLine: GROUP_TICKETS_TEXT.loading })
  })

  it('says the Tickets tab’s own line while it loads, has no Jira or failed', () => {
    expect(groupTicketSidebarView({ kind: 'loading' })).toEqual({
      kind: 'note',
      line: GROUP_TICKETS_TEXT.loading,
    })
    expect(groupTicketSidebarView({ kind: 'not-connected' })).toEqual({
      kind: 'note',
      line: GROUP_TICKETS_TEXT.notConnected,
    })
    expect(groupTicketSidebarView({ kind: 'failed', error: 'Tabs failed.' })).toEqual({
      kind: 'note',
      line: 'Tabs failed.',
    })
  })
})

describe('group ticket paths', () => {
  it('nests a ticket and a run opened from it under the group’s Tickets tab', () => {
    expect(groupTicketsPath('g 1')).toBe('/groups/g%201/tickets')
    expect(groupTicketPath('g1', 'ZNR-804')).toBe('/groups/g1/tickets/ZNR-804')
    expect(groupTicketRunPath('g1', 'ZNR-804', 'run/1')).toBe(
      '/groups/g1/tickets/ZNR-804/process-runs/run%2F1',
    )
  })
})
