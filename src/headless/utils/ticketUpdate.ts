import { signOffOutputSegments } from './groupSignOff'
import { ticketUpdateCardFile } from './ticketUpdateFile'
import { ticketUpdateInReviewPlanView } from './ticketUpdateInReviewPlan'
import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import { resolveResourceNav } from './resourceNav'
import type {
  TicketUpdateCardView,
  TicketUpdateChannel,
  TicketUpdateDraftView,
  TicketUpdateInReviewMove,
  TicketUpdateInReviewView,
  TicketUpdateTemplate,
  TicketUpdatePhase,
  TicketUpdateState,
} from './ticketUpdateTypes'

const isWebLink = (url: string): boolean => /^https?:\/\//i.test(url)

function placeOf(channel: TicketUpdateChannel | undefined): string | undefined {
  if (!channel) return undefined
  if (channel.name) return TICKET_UPDATE_COPY.channel(channel.name)
  return channel.kind === 'thread'
    ? TICKET_UPDATE_COPY.watchedThread
    : TICKET_UPDATE_COPY.watchedChannel
}

/**
 * The line a posted update shows about one ticket's move to in review: where
 * it moved, or why not with "Try again", or — once pressed — on its way at
 * once, then what came of it. Only a refused move is tried again. Pure.
 */
function inReviewView(
  inReview: TicketUpdateInReviewMove,
  state: TicketUpdateState,
): TicketUpdateInReviewView {
  const { ticketKey, move } = inReview
  const retrying = !!state.retryingMove && inReview.canRetry
  const line = retrying
    ? TICKET_UPDATE_COPY.moving(ticketKey, move.status)
    : (move.error ??
      TICKET_UPDATE_COPY.moved(move.detail ?? TICKET_UPDATE_COPY.movedTo(ticketKey, move.status)))
  return {
    line,
    failed: !retrying && !!move.error,
    canRetry: !retrying && inReview.canRetry,
    retrying,
    button: retrying ? TICKET_UPDATE_COPY.retryingMove : TICKET_UPDATE_COPY.retryMove,
    ...(state.moveError && inReview.canRetry && !retrying ? { error: state.moveError } : {}),
  }
}

function withInReview(state: TicketUpdateState): { inReviewMoves?: TicketUpdateInReviewView[] } {
  const moves = state.data?.posted?.inReviewMoves ?? []
  return moves.length > 0 ? { inReviewMoves: moves.map((move) => inReviewView(move, state)) } : {}
}

function withInReviewPlan(state: TicketUpdateState): { inReviewPlan?: TicketUpdateInReviewView } {
  const inReviewPlan = ticketUpdateInReviewPlanView(state.data?.inReviewPlan, !!state.data?.posted)
  return inReviewPlan ? { inReviewPlan } : {}
}

/**
 * The ticket update card a sign-off shows: the post word for word, where it
 * goes, what holds it back, and — once pressed — on its way at once, then
 * where it went. Nothing until the update is read, or while it is not
 * offered. Pure.
 */
export function ticketUpdateCard(state: TicketUpdateState): TicketUpdateCardView | undefined {
  const { data } = state
  if (!data?.offered) return undefined
  const place = placeOf(data.channel)
  const phase: TicketUpdatePhase = data.posted
    ? 'posted'
    : state.posting
      ? 'posting'
      : data.problems.length > 0
        ? 'blocked'
        : 'ready'
  const channel = data.channel
  const posted = data.posted
  const named = place ?? TICKET_UPDATE_COPY.watchedChannel
  const attached = data.attachments ?? []
  return {
    phase,
    title: TICKET_UPDATE_COPY.title,
    label: data.label ?? TICKET_UPDATE_COPY.title,
    ...(data.text !== undefined ? { text: data.text } : {}),
    segments: signOffOutputSegments(data.text ?? ''),
    where: place ? TICKET_UPDATE_COPY.to(place) : TICKET_UPDATE_COPY.nowhere,
    ...(channel && isWebLink(channel.permalink)
      ? {
          channelLink: {
            label:
              channel.kind === 'thread'
                ? TICKET_UPDATE_COPY.openThread
                : TICKET_UPDATE_COPY.openChannel,
            url: channel.permalink,
          },
        }
      : {}),
    ...(attached.length > 0
      ? {
          attachments: {
            label: TICKET_UPDATE_COPY.attached,
            files: attached.map(ticketUpdateCardFile),
          },
        }
      : {}),
    ...(posted ? {} : { attachHint: TICKET_UPDATE_COPY.attachHint }),
    problems: data.problems,
    canPost: phase === 'ready',
    button: phase === 'posting' ? TICKET_UPDATE_COPY.posting : TICKET_UPDATE_COPY.post,
    ...(posted ? { postedLine: TICKET_UPDATE_COPY.posted(named) } : {}),
    ...(posted && isWebLink(posted.permalink)
      ? { postedLink: { label: TICKET_UPDATE_COPY.openPost, url: posted.permalink } }
      : {}),
    ...withInReview(state),
    ...withInReviewPlan(state),
    ...(state.error ? { error: state.error } : {}),
    confirm: {
      title: TICKET_UPDATE_COPY.confirmTitle(named),
      body:
        attached.length > 0
          ? TICKET_UPDATE_COPY.confirmBodyWith(attached.map((file) => file.name))
          : TICKET_UPDATE_COPY.confirmBody,
      confirm: TICKET_UPDATE_COPY.confirm,
      cancel: TICKET_UPDATE_COPY.cancel,
    },
  }
}

function templatePath(template: TicketUpdateTemplate): string | undefined {
  const nav = template.groupId
    ? resolveResourceNav({ kind: 'groupNote', groupId: template.groupId, noteId: template.noteId })
    : template.projectId
      ? resolveResourceNav({ kind: 'note', projectId: template.projectId, noteId: template.noteId })
      : undefined
  return nav?.type === 'path' ? nav.path : undefined
}

/**
 * The ticket update a person writes and posts themselves before the sign-off:
 * the words to post — what they typed, else the written output, else its
 * template filled in so far — with the template to open, where it goes, and,
 * once pressed, on its way at once, then where it went. Nothing until read,
 * or where no one may post their own words. Pure.
 */
export function ticketUpdateDraftCard(state: TicketUpdateState): TicketUpdateDraftView | undefined {
  const { data } = state
  if (!data || (!data.edit && !data.posted)) return undefined
  const place = placeOf(data.channel)
  const named = place ?? TICKET_UPDATE_COPY.watchedChannel
  const channel = data.channel
  const edit = data.edit
  const text = state.draft ?? edit?.text ?? data.text ?? ''
  const posted = data.posted
  const label = data.label ?? TICKET_UPDATE_COPY.title
  const path = edit?.template ? templatePath(edit.template) : undefined
  return {
    title: TICKET_UPDATE_COPY.title,
    label,
    text,
    ...(edit
      ? {
          from: edit.draft ? TICKET_UPDATE_COPY.draftedFrom : TICKET_UPDATE_COPY.writtenFrom(label),
        }
      : {}),
    ...(edit?.template && path ? { templateLink: { label: edit.template.label, path } } : {}),
    where: place ? TICKET_UPDATE_COPY.to(place) : TICKET_UPDATE_COPY.nowhere,
    ...(channel && isWebLink(channel.permalink)
      ? {
          channelLink: {
            label:
              channel.kind === 'thread'
                ? TICKET_UPDATE_COPY.openThread
                : TICKET_UPDATE_COPY.openChannel,
            url: channel.permalink,
          },
        }
      : {}),
    canPost: !posted && !state.posting && text.trim().length > 0,
    posting: state.posting,
    button: state.posting ? TICKET_UPDATE_COPY.posting : TICKET_UPDATE_COPY.post,
    ...(posted ? { postedLine: TICKET_UPDATE_COPY.posted(named) } : {}),
    ...(posted && isWebLink(posted.permalink)
      ? { postedLink: { label: TICKET_UPDATE_COPY.openPost, url: posted.permalink } }
      : {}),
    ...withInReview(state),
    ...withInReviewPlan(state),
    ...(state.error ? { error: state.error } : {}),
    confirm: {
      title: TICKET_UPDATE_COPY.confirmTitle(named),
      body: TICKET_UPDATE_COPY.confirmBody,
      confirm: TICKET_UPDATE_COPY.confirm,
      cancel: TICKET_UPDATE_COPY.cancel,
    },
  }
}
