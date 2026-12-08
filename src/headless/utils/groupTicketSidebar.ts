import { GROUP_TICKETS_TEXT } from './groupTicketConstants'
import type {
  GroupTicketSidebarGroup,
  GroupTicketSidebarSection,
  GroupTicketSidebarView,
} from './groupTicketSidebarTypes'
import type { GroupTicketRow, GroupTicketsView } from './groupTicketTypes'

const enc = encodeURIComponent

/** The group's Tickets tab, the whole list. Pure. */
export function groupTicketsPath(groupId: string): string {
  return `/groups/${enc(groupId)}/tickets`
}

/** A ticket's page, opened from the Tickets tab: the tickets sidebar beside it. Pure. */
export function groupTicketPath(groupId: string, ticketKey: string): string {
  return `${groupTicketsPath(groupId)}/${enc(ticketKey)}`
}

/** A run opened from a ticket's row or page: the run's page with the tickets sidebar beside it. Pure. */
export function groupTicketRunPath(groupId: string, ticketKey: string, runId: string): string {
  return `${groupTicketPath(groupId, ticketKey)}/process-runs/${enc(runId)}`
}

function mineGroups(
  view: Extract<GroupTicketsView, { kind: 'tickets' }>,
): GroupTicketSidebarGroup[] {
  const groups = view.mine.groups
  if (!view.next) return groups
  const [first, ...rest] = groups
  if (!first) return [{ id: 'all', rows: [view.next] }]
  return [{ ...first, rows: [view.next, ...first.rows] }, ...rest]
}

function sectionsOf(
  view: Extract<GroupTicketsView, { kind: 'tickets' }>,
): GroupTicketSidebarSection[] {
  const sections: GroupTicketSidebarSection[] = [
    { id: 'mine', heading: GROUP_TICKETS_TEXT.yours, groups: mineGroups(view) },
    { id: 'others', heading: GROUP_TICKETS_TEXT.othersShort, groups: view.others.groups },
  ]
  return sections.filter((s) => s.groups.some((g) => g.rows.length > 0))
}

function emptyLineOf(view: Extract<GroupTicketsView, { kind: 'tickets' }>): string | undefined {
  if (view.mine.loading) return GROUP_TICKETS_TEXT.loading
  return view.readError ?? view.emptyLine
}

/**
 * The tickets sidebar beside an open ticket or run: the tab on screen's tickets
 * in the Tickets list's own sections, groups and order — the next one to take
 * first among the person's own — with the open ticket's row marked, whatever
 * the case of its key. With no rows, it says why. Pure.
 */
export function groupTicketSidebarView(
  view: GroupTicketsView,
  activeKey?: string,
): GroupTicketSidebarView {
  if (view.kind === 'loading') return { kind: 'note', line: GROUP_TICKETS_TEXT.loading }
  if (view.kind === 'not-connected') {
    return { kind: 'note', line: GROUP_TICKETS_TEXT.notConnected }
  }
  if (view.kind === 'failed') return { kind: 'note', line: view.error }
  const sections = sectionsOf(view)
  const wanted = activeKey?.toUpperCase()
  const active = wanted
    ? sections
        .flatMap((s) => s.groups.flatMap((g) => g.rows))
        .find((r: GroupTicketRow) => r.key.toUpperCase() === wanted)?.key
    : undefined
  const emptyLine = sections.length === 0 ? emptyLineOf(view) : undefined
  return {
    kind: 'tickets',
    tabs: view.tabs,
    tab: view.tab,
    sections,
    ...(active ? { active } : {}),
    ...(emptyLine ? { emptyLine } : {}),
  }
}
