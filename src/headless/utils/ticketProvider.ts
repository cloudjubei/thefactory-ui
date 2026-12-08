import {
  DEFAULT_TICKET_PROVIDER,
  TICKET_PROVIDER_NAMES,
  TICKET_PROVIDER_TEXT,
} from './ticketProviderConstants'
import type { TicketProvider, TicketProviderRef } from './ticketProviderTypes'

/** A ticket system the app knows, or `undefined` for anything else. Pure. */
export function ticketProviderOf(value: unknown): TicketProvider | undefined {
  return typeof value === 'string' && Object.hasOwn(TICKET_PROVIDER_NAMES, value)
    ? (value as TicketProvider)
    : undefined
}

/** The ticket system a response names, read the way the backend writes it: none named is Jira. Pure. */
export function ticketProviderOrDefault(value: unknown): TicketProvider {
  return ticketProviderOf(value) ?? DEFAULT_TICKET_PROVIDER
}

/** A ticket system by the name a person knows it by. Pure. */
export function ticketProviderName(provider: TicketProvider): string {
  return TICKET_PROVIDER_NAMES[provider]
}

/** The words of the way to a ticket in its own system. Pure. */
export function openTicketLabel(provider: TicketProvider): string {
  return TICKET_PROVIDER_TEXT.openIn(ticketProviderName(provider))
}

/** What a ticket that could not be read says, naming where it was read from. Pure. */
export function ticketReadFailedLine(provider: TicketProvider): string {
  return TICKET_PROVIDER_TEXT.readFailed(ticketProviderName(provider))
}

/**
 * A ticket reference's key as a person reads it: an Azure DevOps work item's
 * number after its organization (`acme/4241` reads `4241`), anything else as
 * kept. Pure.
 */
export function ticketRefKey(ref: TicketProviderRef): string {
  if (ref.provider !== 'azure-devops') return ref.externalId
  return ref.externalId.slice(ref.externalId.lastIndexOf('/') + 1) || ref.externalId
}
