import type { GroupTicketRow, GroupTicketRowGroupId } from './groupTicketTypes'
import type { GroupTicketTabItem } from './groupTicketTabTypes'

/** A part of a sidebar list, under its own heading when the Tickets list gives it one. */
export interface GroupTicketSidebarGroup {
  id: GroupTicketRowGroupId
  heading?: string
  rows: GroupTicketRow[]
}

/** The person's tickets, or everyone else's, as the sidebar lists them. */
export interface GroupTicketSidebarSection {
  id: 'mine' | 'others'
  heading: string
  groups: GroupTicketSidebarGroup[]
}

/** What the tickets sidebar shows beside an open ticket or run. */
export type GroupTicketSidebarView =
  | { kind: 'note'; line: string }
  | {
      kind: 'tickets'
      tabs: GroupTicketTabItem[]
      tab: string
      sections: GroupTicketSidebarSection[]
      /** The open ticket's row key, when the list holds it. */
      active?: string
      /** Said when the tab holds nothing to list. */
      emptyLine?: string
    }

/** How a sidebar row reads: the ticket's summary first, as a chat row's title, or its key first, as the Tickets list. */
export type GroupTicketSidebarRowLook = 'summary-first' | 'key-first'
