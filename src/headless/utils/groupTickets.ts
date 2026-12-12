import type { ProcessRun } from 'thefactory-tools/types'
import type { ExternalRef } from '../api'
import { reviewOfferRowView } from './colleagueReviewSource'
import { reviewStartLabel } from './colleagueReviewStart'
import {
  CHAT_TICKET_METADATA_KEY,
  GROUP_TICKETS_TEXT,
  REVIEWED_VERDICT_WORDS,
} from './groupTicketConstants'
import type {
  GroupRunStartedWords,
  GroupTicket,
  GroupTicketReviewNews,
  GroupTicketReviewStage,
  GroupTicketRow,
  GroupTicketRowGroup,
  GroupTicketSection,
  GroupTicketSectionView,
  GroupTicketsState,
  GroupTicketsView,
  TicketChipView,
  TicketLaunchMove,
  TicketMoveDecision,
  TicketMoveFieldView,
  TicketMoveOutcome,
} from './groupTicketTypes'
import { GROUP_TICKET_TAB_ROW_TEXT } from './groupTicketTabConstants'
import {
  groupTicketRepliesView,
  groupTicketRowActions,
  groupTicketShownTab,
  groupTicketTabItems,
} from './groupTicketTabs'
import type { GroupTicketTab } from './groupTicketTabTypes'
import { reviewReplyLine } from './reviewReply'
import { REVIEW_REPLY_TEXT } from './reviewReplyConstants'
import type { ReviewCommitsView } from './reviewCommitsTypes'
import type { ReviewMergeJob } from './colleagueReviewMergeTypes'
import { isProcessRunCurrent } from './processRunCurrent'
import { REVIEW_VERDICT_VIEW } from './colleagueReviewCardConstants'
import { ticketRunState } from './ticketRunState'
import { NO_TICKET_RUNS, TICKET_RUN_TEXT } from './ticketRunStateConstants'
import type { TicketRunIndex, TicketRunState } from './ticketRunStateTypes'
import { ticketProviderOfUrl } from './ticketLinks'
import { openTicketLabel, ticketProviderOf, ticketRefKey } from './ticketProvider'
import { DEFAULT_TICKET_PROVIDER } from './ticketProviderConstants'
import { ticketStatusTone } from './ticketStatus'
import { takeTogetherView } from './ticketTakeTogether'
import type { TakeTogetherView } from './ticketTakeTogetherTypes'
import { timeAgo } from './time'

const NO_SECTION: GroupTicketSection = { list: undefined, readError: null, loadingMore: false }

/** A link a chip may open: only a web page, as a ticket's text and link come from outside. */
export function ticketLink(url: string | undefined): string | undefined {
  if (!url || !URL.canParse(url)) return undefined
  const { protocol } = new URL(url)
  return protocol === 'https:' || protocol === 'http:' ? url : undefined
}

export function ticketChipView(ticket: {
  key: string
  status?: string | undefined
  statusCategory?: string | undefined
  title?: string | undefined
  url?: string | undefined
  /** The ticket system it is in, as a response or reference names it; else read from its link. */
  provider?: string | undefined
}): TicketChipView {
  const { key, status, title } = ticket
  const url = ticketLink(ticket.url)
  const provider =
    ticketProviderOf(ticket.provider) ?? ticketProviderOfUrl(url) ?? DEFAULT_TICKET_PROVIDER
  const named = title ?? key
  const tone = status ? ticketStatusTone(ticket.statusCategory) : 'unknown'
  return {
    key,
    provider,
    ...(status ? { status } : {}),
    ...(tone !== 'unknown' ? { statusTone: tone } : {}),
    ...(url ? { url } : {}),
    label: status ? `${key} · ${status}` : key,
    hint: url ? `${named} — ${openTicketLabel(provider)}` : named,
  }
}

/** A ticket reference's chip: its key as a person reads it, its system, title and link. Pure. */
export function ticketRefChipView(
  ref: {
    provider: string
    externalId: string
    title?: string | undefined
    url?: string | undefined
  },
  extra: { title?: string | undefined; status?: string | undefined } = {},
): TicketChipView {
  return ticketChipView({
    key: ticketRefKey(ref),
    provider: ref.provider,
    status: extra.status,
    title: extra.title ?? ref.title,
    url: ref.url,
  })
}

/** Every ticket a group story takes, in the order linked: its Jira issues and Azure DevOps work items. Pure. */
export function groupStoryTicketRefs(story: {
  externalIds?: readonly ExternalRef[]
}): ExternalRef[] {
  return (story.externalIds ?? []).filter((ref) => ticketProviderOf(ref.provider) !== undefined)
}

/** The ticket a ticket's chat keeps on itself, when it holds one. */
function chatTicketRef(metadata: Record<string, unknown> | undefined): ExternalRef | undefined {
  const ticket = metadata?.[CHAT_TICKET_METADATA_KEY] as Partial<ExternalRef> | undefined
  return typeof ticket?.externalId === 'string' ? (ticket as ExternalRef) : undefined
}

/**
 * The tickets a chat is about, for its context dropdown: the one it keeps first,
 * then every one of the group stories its story is a part of, each once.
 */
export function chatContextTickets({
  metadata,
  memberships = [],
}: {
  metadata?: Record<string, unknown> | undefined
  memberships?: readonly { title: string; externalIds?: readonly ExternalRef[] }[]
}): TicketChipView[] {
  const own = chatTicketRef(metadata)
  const views = [
    ...(own
      ? [ticketRefChipView({ provider: own.provider, externalId: own.externalId, url: own.url })]
      : []),
    ...memberships.flatMap(({ title, externalIds }) =>
      groupStoryTicketRefs({ ...(externalIds ? { externalIds } : {}) }).map((ref) =>
        ticketRefChipView(ref, { title }),
      ),
    ),
  ]
  return views.filter((view, at) => views.findIndex((t) => t.key === view.key) === at)
}

/** Each sprint ticket's status by key: what a group story's chip reads its status from. */
export function groupTicketStatuses(
  tickets: readonly Pick<GroupTicket, 'key' | 'status'>[] | undefined,
): Record<string, string> {
  return Object.fromEntries(
    (tickets ?? []).flatMap((t) => (t.status ? [[t.key, t.status] as const] : [])),
  )
}

/** A group story's chips, one per ticket it takes. A ticket off the sprint list has no status to show, so it says its key. Pure. */
export function groupStoryTicketChips(
  story: { externalIds?: readonly ExternalRef[] },
  statuses: Readonly<Record<string, string>>,
): TicketChipView[] {
  return groupStoryTicketRefs(story).map((ref) =>
    ticketRefChipView(ref, { status: statuses[ticketRefKey(ref)] }),
  )
}

/** The reply waiting to start a ticket's next round: a next-round update still new. */
function waitingReply(ticket: GroupTicket): GroupTicket['reviewOffer'] {
  const offer = ticket.reviewOffer
  return offer?.kind === 'next-round' && offer.state === 'new' ? offer : undefined
}

function reviewNewsOf(
  ticket: GroupTicket,
  commits: ReviewCommitsView | undefined,
  now: number,
): GroupTicketReviewNews | undefined {
  if (!ticket.reviewOpen) return undefined
  const offer = waitingReply(ticket)
  if (offer) {
    const who = REVIEW_REPLY_TEXT.replied(offer.author.trim() || REVIEW_REPLY_TEXT.someone)
    const when = timeAgo(now, Date.parse(offer.postedAt))
    return {
      reply: reviewReplyLine(who, when, undefined),
      ...(commits ? { commits } : {}),
      line: reviewReplyLine(who, when, commits),
    }
  }
  return commits && commits.tone !== 'quiet' ? { commits, line: commits.label } : undefined
}

/**
 * Where a ticket's review stands, in either mode: `reviewing` while its review
 * chat is open, a review run of its (`reviews`) is current, or its latest
 * recorded round asked for changes and the review is open; `reviewed` once
 * that round approved and no update came after it; `undefined`, still to
 * review. Pure.
 */
export function ticketReviewStage(
  ticket: Pick<GroupTicket, 'reviewOpen' | 'reviewRound' | 'reviewOffer'>,
  reviews: readonly ProcessRun[] = [],
): GroupTicketReviewStage | undefined {
  const round = ticket.reviewRound
  if (ticket.reviewOpen || reviews.some(isProcessRunCurrent)) return 'reviewing'
  if (!round) return undefined
  if (round.verdict === 'changes-requested') return round.closed ? undefined : 'reviewing'
  const offer = ticket.reviewOffer
  return offer && Date.parse(offer.postedAt) > Date.parse(round.recordedAt) ? undefined : 'reviewed'
}

/** A reviewed ticket's round as its run line says it, opening its newest review run, else its review chat. */
function reviewedRunState(
  key: string,
  round: NonNullable<GroupTicket['reviewRound']>,
  reviews: readonly ProcessRun[] | undefined,
  now: number,
): TicketRunState | undefined {
  if (round.verdict === 'changes-requested') return undefined
  const name = GROUP_TICKETS_TEXT.review
  const state = GROUP_TICKETS_TEXT.reviewedRound(
    round.n,
    REVIEWED_VERDICT_WORDS[round.verdict],
    round.merged,
  )
  const run = reviews?.[0]
  return {
    kind: 'review',
    name,
    state,
    label: TICKET_RUN_TEXT.line(name, state),
    hint: GROUP_TICKETS_TEXT.reviewedHint(state, timeAgo(now, Date.parse(round.recordedAt))),
    tone: REVIEW_VERDICT_VIEW[round.verdict].tone,
    asks: false,
    live: false,
    open: run
      ? { kind: 'run', scope: run.scope, runId: run.id }
      : { kind: 'review-chat', ticketKey: key },
  }
}

/** The runs a list reads its rows' runs from, and the merges of the tickets whose review run works. */
interface RowRuns {
  index: TicketRunIndex
  merges: Readonly<Record<string, ReviewMergeJob>>
}

function ticketRow(
  ticket: GroupTicket,
  tab: GroupTicketTab | undefined,
  state: Pick<GroupTicketsState, 'starting' | 'reviewing' | 'picked'>,
  now: number,
  commits: ReviewCommitsView | undefined,
  runs: RowRuns,
  provider: string | undefined,
): GroupTicketRow {
  const { key, summary, priority, status, statusCategory, url, groupStory, chatOpen } = ticket
  const review = state.reviewing[key]
  const actions = groupTicketRowActions(ticket, tab)
  const { starting } = state
  const news = reviewNewsOf(ticket, commits, now)
  const reviews = runs.index.reviews.get(key.toUpperCase())
  const stage = ticketReviewStage(ticket, reviews)
  const run =
    ticketRunState(ticket, runs.index, now, runs.merges) ??
    (stage === 'reviewed' && ticket.reviewRound
      ? reviewedRunState(key, ticket.reviewRound, reviews, now)
      : undefined)
  return {
    key,
    summary,
    ...(priority ? { priority } : {}),
    chip: ticketChipView({ key, status, statusCategory, title: summary, url, provider }),
    ...(groupStory ? { work: groupStory } : {}),
    chatOpen,
    reviewOpen: ticket.reviewOpen,
    ...(review ? { reviewing: reviewStartLabel(review) } : {}),
    ...(ticket.reviewOffer ? { offer: reviewOfferRowView(ticket.reviewOffer, now) } : {}),
    actions,
    ...(ticket.replies && actions.includes('replies')
      ? { replies: groupTicketRepliesView(ticket.replies, now) }
      : {}),
    ...(starting && (starting.key === key || starting.alsoKeys?.includes(key))
      ? { starting: starting.action }
      : {}),
    ...(actions.includes('take') ? { picked: state.picked.includes(key) } : {}),
    hint: GROUP_TICKET_TAB_ROW_TEXT.openTicket(key),
    ...(news ? { reviewNews: news } : {}),
    ...(stage ? { reviewStage: stage } : {}),
    ...(run ? { run } : {}),
  }
}

/** Every row of a list, its groups in order. Pure. */
export function groupTicketSectionRows(
  section: Pick<GroupTicketSectionView, 'groups'>,
): GroupTicketRow[] {
  return section.groups.flatMap((group) => group.rows)
}

function oneGroup(rows: GroupTicketRow[]): GroupTicketRowGroup[] {
  return rows.length > 0 ? [{ id: 'all', rows }] : []
}

/**
 * Everyone else's rows, split once some are reviewing or reviewed: the ones
 * reviewing first, those with a reply waiting on top, newest reply first, then
 * the ones to review, then the reviewed ones. One list, as before, while none
 * is reviewing or reviewed.
 */
function othersGroups(
  rows: GroupTicketRow[],
  tickets: readonly GroupTicket[],
): GroupTicketRowGroup[] {
  const replied = new Map<string, number>()
  for (const ticket of tickets) {
    const offer = waitingReply(ticket)
    if (offer && ticket.reviewOpen) replied.set(ticket.key, Date.parse(offer.postedAt))
  }
  const reviewing = rows.filter((r) => r.reviewStage === 'reviewing')
  const reviewed = rows.filter((r) => r.reviewStage === 'reviewed')
  if (reviewing.length === 0 && reviewed.length === 0) return oneGroup(rows)
  const toReview = rows.filter((r) => !r.reviewStage)
  const sorted = [
    ...reviewing
      .filter((r) => replied.has(r.key))
      .sort((a, b) => replied.get(b.key)! - replied.get(a.key)!),
    ...reviewing.filter((r) => !replied.has(r.key)),
  ]
  const groups: GroupTicketRowGroup[] = [
    { id: 'reviewing', heading: GROUP_TICKETS_TEXT.reviewing, rows: sorted },
    { id: 'to-review', heading: GROUP_TICKETS_TEXT.toReview, rows: toReview },
    { id: 'reviewed', heading: GROUP_TICKETS_TEXT.reviewed, rows: reviewed },
  ]
  return groups.filter((group) => group.rows.length > 0)
}

function listLine(rows: readonly GroupTicketRow[]): string {
  if (rows.length === 0) return ''
  const withWork = rows.filter((r) => r.work).length
  const count = `${rows.length} ticket${rows.length === 1 ? '' : 's'}`
  if (withWork === 0) return count
  return `${count} · ${withWork} ${withWork === 1 ? 'has' : 'have'} work`
}

function sideView(
  groups: GroupTicketRowGroup[],
  emptyLine: string | undefined,
): GroupTicketSectionView {
  const rows = groupTicketSectionRows({ groups })
  return {
    groups,
    line: listLine(rows),
    ...(rows.length === 0 && emptyLine ? { emptyLine } : {}),
    loading: false,
    canLoadMore: false,
    loadingMore: false,
  }
}

function searchView(
  search: GroupTicketsState['search'],
  rows: GroupTicketRow[],
): GroupTicketSectionView {
  const { list, readError, loadingMore } = search
  return {
    groups: oneGroup(rows),
    line: listLine(rows),
    ...(list?.tickets.length === 0
      ? { emptyLine: GROUP_TICKETS_TEXT.noResults(search.query) }
      : {}),
    loading: !list && !readError,
    ...(readError ? { readError } : {}),
    canLoadMore: Boolean(list?.nextPageToken),
    loadingMore,
  }
}

/**
 * What the Tickets tab shows: the group's tabs with their counts, and the tab
 * on screen split into the person's tickets and everyone else's, each row
 * with its tab's actions for its side. A search stands in for the tab while
 * it is on, each row with the actions of the tab it falls in. The next
 * ticket is only ever one of the person's the tab lets them take. `now` says
 * how long ago each update and reply came. Everyone else's tickets under
 * review stand apart above the rest, each saying the reply waiting on it and
 * what its pull requests did since the last round, from `commits` by key once
 * read. Each row says the run working its ticket, from `runs` read once for
 * the whole list, a review run that merges saying its merge from `merges`.
 */
export function groupTicketsView(
  state: GroupTicketsState,
  now = Date.now(),
  commits: Readonly<Record<string, ReviewCommitsView>> = {},
  runs: TicketRunIndex = NO_TICKET_RUNS,
  merges: Readonly<Record<string, ReviewMergeJob>> = {},
): GroupTicketsView {
  const { tabs: read, byTab, tabCounts, search, startError, offerError } = state
  const tabs = read.tabs
  if (!tabs) return read.readError ? { kind: 'failed', error: read.readError } : { kind: 'loading' }
  const shown = groupTicketShownTab(tabs, state.tab)
  const section = (shown && byTab[shown.id]) || NO_SECTION
  const { list } = section
  if (list?.connected === false || search.list?.connected === false) {
    return { kind: 'not-connected' }
  }

  const provider = (list ?? search.list)?.provider
  const rowOf = (t: GroupTicket, tab: GroupTicketTab | undefined) =>
    ticketRow(t, tab, state, now, commits[t.key], { index: runs, merges }, provider)
  const rows = (list?.tickets ?? []).map((t) => rowOf(t, shown))
  const mineKeys = new Set((list?.tickets ?? []).filter((t) => t.mine).map((t) => t.key))
  const mineRows = rows.filter((r) => mineKeys.has(r.key))
  const next = mineRows.find((r) => r.key === list?.nextTicketKey && r.actions.includes('take'))
  const empty = list !== undefined && list.tickets.length === 0
  const say = (line: string) => (list && !empty ? line : undefined)
  const tabOf = (ticket: GroupTicket) => tabs.find((t) => t.id === ticket.tabId)
  const mine = sideView(
    oneGroup(mineRows.filter((r) => r !== next)),
    next ? undefined : say(GROUP_TICKET_TAB_ROW_TEXT.noneYours),
  )
  return {
    kind: 'tickets',
    tabs: groupTicketTabItems(tabs, tabCounts),
    tab: shown?.id ?? '',
    onlyMine: state.onlyMine,
    ...(next ? { next } : {}),
    mine: { ...mine, loading: !list && !section.readError },
    others: sideView(
      othersGroups(
        rows.filter((r) => !mineKeys.has(r.key)),
        list?.tickets ?? [],
      ),
      say(GROUP_TICKET_TAB_ROW_TEXT.noneOthers),
    ),
    ...(empty ? { emptyLine: GROUP_TICKET_TAB_ROW_TEXT.emptyTab } : {}),
    canLoadMore: Boolean(list?.nextPageToken),
    loadingMore: section.loadingMore,
    ...(search.query
      ? {
          search: {
            query: search.query,
            ...searchView(
              search,
              (search.list?.tickets ?? []).map((t) => rowOf(t, tabOf(t))),
            ),
          },
        }
      : {}),
    ...(section.readError ? { readError: section.readError } : {}),
    ...(startError ? { startError } : {}),
    starting: state.starting !== undefined,
    ...withTogether(state, [...(list?.tickets ?? []), ...(search.list?.tickets ?? [])]),
    offerCount: (list ?? search.list)?.reviewOfferCount ?? 0,
    ...(offerError ? { offerError } : {}),
  }
}

function withTogether(
  state: GroupTicketsState,
  tickets: readonly GroupTicket[],
): { together?: TakeTogetherView } {
  const together = takeTogetherView({ ...state, tickets })
  return together ? { together } : {}
}

/**
 * The tickets under review on the tab on screen and in the search, each once:
 * the ones whose commits since review the list reads. Pure.
 */
export function reviewOpenTicketKeys(state: GroupTicketsState): string[] {
  const tabs = state.tabs.tabs
  const shown = tabs ? groupTicketShownTab(tabs, state.tab) : undefined
  const tickets = [
    ...((shown && state.byTab[shown.id]?.list?.tickets) || []),
    ...(state.search.list?.tickets ?? []),
  ]
  return [...new Set(tickets.filter((t) => t.reviewOpen).map((t) => t.key))]
}

/** What a launch card draws of a ticket: a whole move to tick, why there is none, or nothing. */
export function ticketMoveField(
  move: TicketLaunchMove | undefined,
): TicketMoveFieldView | undefined {
  if (!move) return undefined
  const { ticketKey, ticketTitle, ticketUrl, ticketStatus, change, transitionId, unavailable } =
    move
  const named = {
    ticketKey,
    chip: ticketChipView({
      key: ticketKey,
      status: ticketStatus,
      title: ticketTitle,
      url: ticketUrl,
    }),
    ...(ticketTitle ? { title: ticketTitle } : {}),
  }
  if (unavailable) return { kind: 'unavailable', ...named, text: unavailable }
  if (!change || !transitionId) return undefined
  return { kind: 'offer', ...named, change, decision: { ticketKey, transitionId } }
}

/** What a launch card draws of every ticket the group story takes, in the order linked: each one with a move or a reason. Pure. */
export function ticketMoveFields(
  moves: readonly TicketLaunchMove[] | undefined,
): TicketMoveFieldView[] {
  return (moves ?? []).flatMap((move) => {
    const field = ticketMoveField(move)
    return field ? [field] : []
  })
}

/** The moves a launch sends: every one the card offered that the person left ticked. Pure. */
export function ticketMoveDecisionsOf(
  fields: readonly TicketMoveFieldView[],
  unticked: Readonly<Record<string, boolean>>,
): TicketMoveDecision[] {
  return fields.flatMap((field) =>
    field.kind === 'offer' && !unticked[field.ticketKey] ? [field.decision] : [],
  )
}

/**
 * What a started run says. The backend ends its sentence with what became of
 * each ticket; every move that failed is lifted out to stand on its own, and
 * said once. Pure.
 */
export function groupRunStartedWords(started: {
  message: string
  ticketMoves?: readonly TicketMoveOutcome[]
}): GroupRunStartedWords {
  const failed = (started.ticketMoves ?? []).filter((move) => !move.moved)
  if (failed.length === 0) return { message: started.message }
  const message = failed.reduce((said, move) => {
    const at = said.lastIndexOf(move.message)
    return at < 0 ? said : `${said.slice(0, at)}${said.slice(at + move.message.length)}`
  }, started.message)
  return {
    message: message.replace(/\s{2,}/g, ' ').trim(),
    notMoved: failed.map((move) => move.message),
  }
}

/** Whether a group's Tickets tab shows only the person's own tickets, as remembered. Pure. */
export function groupTicketsOnlyMine(
  saved: Readonly<Record<string, boolean>> | undefined,
  groupId: string,
): boolean {
  return saved?.[groupId] === true
}

/** What is remembered once a group's Tickets tab is switched: only groups on Mine are kept. Pure. */
export function withGroupTicketsOnlyMine(
  saved: Readonly<Record<string, boolean>> | undefined,
  groupId: string,
  mine: boolean,
): Record<string, boolean> {
  const { [groupId]: _was, ...rest } = saved ?? {}
  return mine ? { ...rest, [groupId]: true } : rest
}
