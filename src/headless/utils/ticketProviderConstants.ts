import type { TicketProvider } from './ticketProviderTypes'

/** The provider a response or reference with none named means. */
export const DEFAULT_TICKET_PROVIDER: TicketProvider = 'jira'

/** Each ticket system by the name a person knows it by. */
export const TICKET_PROVIDER_NAMES: Readonly<Record<TicketProvider, string>> = {
  jira: 'Jira',
  'azure-devops': 'Azure DevOps',
}

export const TICKET_PROVIDER_TEXT = {
  openIn: (name: string) => `Open in ${name}`,
  readFailed: (name: string) => `Could not read the ticket from ${name}.`,
} as const
