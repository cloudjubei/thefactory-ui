import type { GroupTicketSidebarRowLook } from './groupTicketSidebarTypes'

/** What the tickets sidebar says. */
export const GROUP_TICKET_SIDEBAR_TEXT = {
  back: 'Back',
  backHint: 'Back to all tickets',
  label: 'Tickets',
  tab: 'Tab',
} as const

export const GROUP_TICKET_SIDEBAR_ROW_LOOKS: readonly GroupTicketSidebarRowLook[] = [
  'summary-first',
  'key-first',
]

/** The row look that ships. */
export const GROUP_TICKET_SIDEBAR_DEFAULT_ROW_LOOK: GroupTicketSidebarRowLook = 'summary-first'

export const GROUP_TICKET_SIDEBAR_ROW_LOOK_LABELS: Readonly<
  Record<GroupTicketSidebarRowLook, string>
> = {
  'summary-first': 'Summary first',
  'key-first': 'Key first',
}
