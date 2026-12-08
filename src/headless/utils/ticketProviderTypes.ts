/** The ticket systems a group's Tickets read: Jira issues or Azure DevOps work items. */
export type TicketProvider = 'jira' | 'azure-devops'

/** A ticket reference as stories and chats keep it. */
export interface TicketProviderRef {
  provider: string
  externalId: string
}
