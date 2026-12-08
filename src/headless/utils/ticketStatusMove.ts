import { jiraIssueKeyProject } from 'thefactory-tools/utils'
import { cleanCliToolName } from './cliRunner'
import { ticketLink } from './groupTickets'
import { ticketStatusLozenge } from './ticketStatus'
import type { TicketStatusLozengeView } from './ticketCardTypes'
import { ticketUrlOnSite } from './ticketLinks'
import type { TicketSite } from './ticketLinksTypes'
import { DEFAULT_TICKET_PROVIDER } from './ticketProviderConstants'
import type { TicketProvider } from './ticketProviderTypes'
import {
  TICKET_STATUS_MOVE_OUTCOME,
  TICKET_STATUS_MOVE_TEXT,
  TICKET_STATUS_MOVE_TOOLS,
} from './ticketStatusMoveConstants'
import type {
  TicketMoveArgs,
  TicketStatusMoveInput,
  TicketStatusMoveOutcome,
  TicketStatusMoveView,
} from './ticketStatusMoveTypes'
import { toolRowReason } from './toolPreview'

type Rec = Record<string, unknown>

const record = (v: unknown): Rec =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Rec) : {}

const text = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined

const idText = (v: unknown): string | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? String(v) : text(v)

/**
 * The ticket system a tool call moves a ticket's status in, under its bare name
 * or a CLI's prefixed one; `undefined` for any other tool. Pure.
 */
export function ticketStatusMoveProvider(name: string | undefined): TicketProvider | undefined {
  if (name === undefined) return undefined
  const bare = cleanCliToolName(name)
  return (Object.keys(TICKET_STATUS_MOVE_TOOLS) as TicketProvider[]).find(
    (provider) => TICKET_STATUS_MOVE_TOOLS[provider] === bare,
  )
}

/**
 * Whether a move's ticket preview can be read through the chat's ticket site:
 * a site of the move's own system, and a key that names a ticket there, a Jira
 * issue key or an Azure DevOps work item's number. Pure.
 */
export function isTicketMoveKeyReadable(
  provider: TicketProvider,
  key: string,
  site: TicketSite | undefined,
): boolean {
  if (!site || (site.provider ?? DEFAULT_TICKET_PROVIDER) !== provider) return false
  return provider === 'azure-devops'
    ? /^[1-9]\d*$/.test(key)
    : jiraIssueKeyProject(key) !== undefined
}

/**
 * Whether the host can read where a move's ask leads, beside the ask: only a
 * Jira move, which may name its target by transition id. An Azure DevOps move
 * names its state outright. Pure.
 */
export function readsTicketMoveAsk(provider: TicketProvider): boolean {
  return provider === 'jira'
}

/** Whether a tool call moves a ticket's status, in any ticket system. Pure. */
export function isTicketStatusMoveTool(name: string | undefined): boolean {
  return ticketStatusMoveProvider(name) !== undefined
}

/**
 * A status move's arguments as one shape: Jira's `issueKey`, `transition` and
 * `comment`, or Azure DevOps's `id` (a number or its text) and `state`. Pure.
 */
export function ticketMoveArgsOf(
  provider: TicketProvider | undefined,
  raw: unknown,
): TicketMoveArgs {
  const args = record(raw)
  const azure = provider === 'azure-devops'
  const key = azure ? idText(args.id) : text(args.issueKey)
  const target = text(azure ? args.state : args.transition)
  const comment = text(args.comment)
  return {
    ...(key ? { key } : {}),
    ...(target ? { target } : {}),
    ...(comment ? { comment } : {}),
  }
}

/** The arguments of a move as its tool takes them, from their one shape: what an ask's card reads back. Pure. */
export function ticketMoveCallArgs(
  provider: TicketProvider | undefined,
  { key, target, comment }: TicketMoveArgs,
): Record<string, string> {
  const azure = provider === 'azure-devops'
  return {
    ...(key ? { [azure ? 'id' : 'issueKey']: key } : {}),
    ...(target ? { [azure ? 'state' : 'transition']: target } : {}),
    ...(comment ? { comment } : {}),
  }
}

function outcomeOf(resultType: string | undefined, refused: boolean): TicketStatusMoveOutcome {
  if (refused || resultType === 'errored') return 'failed'
  if (resultType === 'not_allowed') return 'declined'
  if (resultType === 'aborted') return 'cancelled'
  if (resultType === 'running') return 'moving'
  return resultType === 'success' ? 'moved' : 'asking'
}

function statusOf(raw: unknown): TicketStatusLozengeView | undefined {
  if (typeof raw === 'string') return ticketStatusLozenge(text(raw), undefined)
  const { status, statusCategory } = record(raw)
  return ticketStatusLozenge(text(status), text(statusCategory))
}

/**
 * What an agent's `transition` names a move by, fit to show: a status or a
 * transition by name. A transition id names nothing a person reads, so it is
 * `undefined`, as is no transition. Pure.
 */
export function ticketMoveTargetName(transition: string | undefined): string | undefined {
  const named = text(transition)
  return named && !/^\d+$/.test(named) ? named : undefined
}

function targetOf(
  target: string | undefined,
  provider: TicketProvider,
): TicketStatusLozengeView | undefined {
  if (!target) return undefined
  const named = provider === 'azure-devops' ? target : ticketMoveTargetName(target)
  return { label: named ?? TICKET_STATUS_MOVE_TEXT.newStatus, tone: 'unknown' }
}

/**
 * A ticket status move as its row and its ask show it: Jira's
 * `transitionJiraIssue`, or Azure DevOps's `transitionAzureWorkItem`, whose
 * target is always a state by name. A finished move reads the move's answer:
 * the ticket and the statuses it moved between. An older
 * row with no such answer keeps its key and the target the agent asked for. An
 * ask shows the status its move leads to as the host read it beside the ask,
 * else the target as the agent named it, and where the ticket stands now once
 * its preview is read. A transition id is never shown: until the read says
 * where it goes, the target is named neutrally. A failed, refused or cancelled move shows why and no statuses. Pure.
 */
export function ticketStatusMoveView(input: TicketStatusMoveInput): TicketStatusMoveView {
  const provider = input.provider ?? DEFAULT_TICKET_PROVIDER
  const args = ticketMoveArgsOf(provider, input.args)
  const answer = record(input.result)
  const refusal = text(answer.error)
  const outcome = outcomeOf(input.resultType, refusal !== undefined)
  const moved = outcome === 'moved'
  const open = moved || outcome === 'asking' || outcome === 'moving'
  const answeredKey =
    provider === 'azure-devops' ? (idText(answer.id) ?? idText(answer.key)) : text(answer.key)
  const key = (moved ? answeredKey : undefined) ?? args.key ?? TICKET_STATUS_MOVE_TEXT.unknownTicket
  const site =
    (input.site?.provider ?? DEFAULT_TICKET_PROVIDER) === provider ? input.site : undefined
  const url =
    (moved ? ticketLink(text(answer.url)) : undefined) ??
    ticketLink(input.preview?.url) ??
    ticketUrlOnSite(site?.baseUrl, key, provider)
  const title =
    (moved ? (text(answer.summary) ?? text(answer.title)) : undefined) ??
    text(input.preview?.summary)
  const from = moved
    ? statusOf(answer.from)
    : ticketStatusLozenge(input.preview?.status, input.preview?.statusCategory)
  const asked = ticketStatusLozenge(input.askedTo?.status, input.askedTo?.statusCategory)
  const to = (moved ? statusOf(answer.to) : asked) ?? targetOf(args.target, provider)
  const { comment } = args
  const error = open
    ? undefined
    : (refusal ?? toolRowReason(outcome === 'declined' ? 'not_allowed' : 'errored', input.result))
  return {
    key,
    provider,
    ...(url ? { url } : {}),
    ...(title ? { title } : {}),
    ...(open && from ? { from } : {}),
    ...(open && to ? { to } : {}),
    ...(open && to
      ? { line: [from?.label, TICKET_STATUS_MOVE_TEXT.arrow, to.label].filter(Boolean).join(' ') }
      : {}),
    ...(open && comment ? { comment } : {}),
    outcome,
    note: TICKET_STATUS_MOVE_OUTCOME[outcome],
    ...(error ? { error } : {}),
  }
}
