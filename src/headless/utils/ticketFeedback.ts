import {
  TICKET_FEEDBACK_CLAMP_CHARS,
  TICKET_FEEDBACK_CLAMP_LINES,
  TICKET_FEEDBACK_COPY,
  TICKET_FEEDBACK_MONTHS,
  TICKET_FEEDBACK_SOURCE,
} from './ticketFeedbackConstants'
import type {
  TicketFeedbackAsk,
  TicketFeedbackAskView,
  TicketFeedbackCardView,
  TicketFeedbackItem,
  TicketFeedbackItemView,
  TicketFeedbackLeg,
  TicketFeedbackPickView,
  TicketFeedbackState,
} from './ticketFeedbackTypes'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

const isWebLink = (url: string): boolean => /^https?:\/\//i.test(url)

/** When an item was written, in a few words: `5m ago`, `3h ago`, `2d ago`, then `Nov 2`. Pure. */
export function ticketFeedbackTime(at: string, now: number): string {
  const then = Date.parse(at)
  if (Number.isNaN(then)) return ''
  const diff = Math.max(0, now - then)
  if (diff < MINUTE) return TICKET_FEEDBACK_COPY.justNow
  if (diff < HOUR) return TICKET_FEEDBACK_COPY.minutesAgo(Math.floor(diff / MINUTE))
  if (diff < DAY) return TICKET_FEEDBACK_COPY.hoursAgo(Math.floor(diff / HOUR))
  if (diff < WEEK) return TICKET_FEEDBACK_COPY.daysAgo(Math.floor(diff / DAY))
  const date = new Date(then)
  const day = `${TICKET_FEEDBACK_MONTHS[date.getMonth()]} ${date.getDate()}`
  return date.getFullYear() === new Date(now).getFullYear() ? day : `${day}, ${date.getFullYear()}`
}

/**
 * Which repo "Ask for changes" sends back: the one a pull request comment is
 * about, or the only one there is; otherwise the person picks. Pure.
 */
export function ticketFeedbackPick(
  item: TicketFeedbackItem,
  legs: readonly TicketFeedbackLeg[],
): TicketFeedbackPickView {
  const options = legs.map((leg) => ({ value: leg.legId, label: leg.name }))
  const named = item.projectId ? legs.find((leg) => leg.projectId === item.projectId) : undefined
  const chosen = named ?? (legs.length === 1 ? legs[0] : undefined)
  return {
    needed: legs.length > 1 && !chosen,
    options,
    ...(chosen ? { legId: chosen.legId } : {}),
  }
}

const isClamped = (text: string): boolean =>
  text.length > TICKET_FEEDBACK_CLAMP_CHARS || text.split('\n').length > TICKET_FEEDBACK_CLAMP_LINES

function askView(
  item: TicketFeedbackItem,
  legs: readonly TicketFeedbackLeg[],
  ask: TicketFeedbackAsk | undefined,
): TicketFeedbackAskView {
  const pick = ticketFeedbackPick(item, legs)
  const chosen = legs.find((leg) => leg.legId === pick.legId)
  return {
    phase: ask && ask.status !== 'failed' ? 'sent' : 'ready',
    button: TICKET_FEEDBACK_COPY.ask,
    sentLabel: TICKET_FEEDBACK_COPY.sent,
    ...(ask?.status === 'failed' ? { error: ask.error } : {}),
    pick,
    confirm: {
      title: TICKET_FEEDBACK_COPY.confirmTitle,
      body: chosen
        ? TICKET_FEEDBACK_COPY.confirmBodyTo(chosen.name)
        : TICKET_FEEDBACK_COPY.confirmBodyPick,
      pickLabel: TICKET_FEEDBACK_COPY.pickLabel,
      noteLabel: TICKET_FEEDBACK_COPY.noteLabel,
      notePlaceholder: TICKET_FEEDBACK_COPY.notePlaceholder,
      confirm: TICKET_FEEDBACK_COPY.confirm,
      cancel: TICKET_FEEDBACK_COPY.cancel,
    },
  }
}

function itemView(
  item: TicketFeedbackItem,
  legs: readonly TicketFeedbackLeg[],
  ask: TicketFeedbackAsk | undefined,
  now: number,
): TicketFeedbackItemView {
  return {
    id: item.id,
    author: item.author,
    source: TICKET_FEEDBACK_SOURCE[item.source],
    time: ticketFeedbackTime(item.at, now),
    at: item.at,
    text: item.text,
    clamped: isClamped(item.text),
    ...(isWebLink(item.link) ? { link: { label: TICKET_FEEDBACK_COPY.open, url: item.link } } : {}),
    ask: askView(item, legs, ask),
  }
}

/**
 * The feedback under a posted ticket update: each Slack reply and pull request
 * comment oldest first, with "Ask for changes" sending one repo back — sent at
 * once, rolled back with why on a refusal. Nothing until read, or while
 * nothing was posted. Pure.
 */
export function ticketFeedbackCard(
  state: TicketFeedbackState,
  legs: readonly TicketFeedbackLeg[],
  now: number,
): TicketFeedbackCardView | undefined {
  const { data } = state
  if (!data?.posted) return undefined
  return {
    title: TICKET_FEEDBACK_COPY.title,
    items: data.items.map((item) => itemView(item, legs, state.asks[item.id], now)),
    ...(data.items.length === 0 ? { empty: TICKET_FEEDBACK_COPY.empty } : {}),
    problems: data.problems,
    ...(state.readError ? { readError: state.readError } : {}),
    ...(isWebLink(data.posted.permalink)
      ? { postedLink: { label: TICKET_FEEDBACK_COPY.openPost, url: data.posted.permalink } }
      : {}),
  }
}
