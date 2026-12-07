import type { ProcessManagerHold, ProcessRun } from 'thefactory-tools/types'
import { getChatContext, processManagerCauseOfferOn } from 'thefactory-tools/utils'

import { featureRequestChatContext, featureRequestStatusView } from './featureRequestView'
import {
  PROCESS_STOP_CAUSE_COPY as COPY,
  PROCESS_STOP_CAUSE_SENDING,
} from './processStopCauseConstants'
import type {
  ProcessStopCauseInput,
  ProcessStopCausePending,
  ProcessStopCauseView,
} from './processStopCauseTypes'

type Token = { runId: string; parkedAt: number }

function tokenOf(holder: Pick<ProcessRun, 'id' | 'park'> | undefined): Token | undefined {
  return holder?.park ? { runId: holder.id, parkedAt: holder.park.parkedAt } : undefined
}

const onStop = (token: Token, on: Token | undefined) =>
  !!on && on.runId === token.runId && on.parkedAt === token.parkedAt

function heldRequest(hold: ProcessManagerHold | undefined, token: Token) {
  return hold && onStop(token, hold) && hold.dependsOn.kind === 'feature-request'
    ? hold.dependsOn
    : undefined
}

function pendingOn(pending: ProcessStopCausePending | undefined, token: Token) {
  return pending && onStop(token, pending) ? pending : undefined
}

/**
 * The request a stop caused elsewhere waits on: the one the run's hold on that
 * stop names, else the one a move just taken answered with. Pure.
 */
export function processStopCauseRequestId(
  root: Pick<ProcessRun, 'manager'> | undefined,
  holder: Pick<ProcessRun, 'id' | 'park'> | undefined,
  pending?: ProcessStopCausePending,
): string | undefined {
  const token = tokenOf(holder)
  if (!token) return undefined
  return (
    heldRequest(root?.manager?.hold, token)?.requestId ??
    pendingOn(pending, token)?.taken?.requestId
  )
}

/**
 * A stop whose cause the manager found in another project, as its card shows
 * it: both moves offered; once one is taken (or on its way), waiting on that
 * project's request — its row, its status, and the chat working it when fixed
 * here; delivered once the request is. A declined or failed request offers the
 * moves again. Nothing when the offer is not on this stop. Pure.
 */
export function processStopCauseView(
  input: ProcessStopCauseInput,
): ProcessStopCauseView | undefined {
  const token = tokenOf(input.holder)
  const offer = token ? processManagerCauseOfferOn(input.root?.manager, token) : undefined
  if (!token || !offer) return undefined
  const { cause } = offer
  const held = heldRequest(input.root?.manager?.hold, token)
  const pending = pendingOn(input.pending, token)
  const requestId = held?.requestId ?? pending?.taken?.requestId
  const request = requestId && input.request?.id === requestId ? input.request : undefined
  const projectId =
    request?.targetProjectId ?? held?.projectId ?? pending?.taken?.projectId ?? cause.projectId
  const projectTitle = input.projectTitle?.(projectId) ?? projectId
  const declined = request?.status === 'rejected' || request?.status === 'failed'
  if ((!held && !pending) || declined) {
    return {
      state: 'offer',
      projectId,
      projectTitle,
      heading: COPY.heading(projectTitle),
      missing: cause.missing,
      evidence: cause.evidence,
      moves: [
        { move: 'fix-inline', label: COPY.fixLabel, detail: COPY.fixDetail(projectTitle) },
        {
          move: 'request-from-project',
          label: COPY.askLabel(projectTitle),
          detail: COPY.askDetail(projectTitle),
        },
      ],
      footnote: COPY.footnote,
    }
  }
  const delivered = request?.status === 'completed'
  const work = request?.handling?.work
  const chatKey =
    work?.mode === 'chat' ? work.chatContextId : request ? undefined : pending?.taken?.chatContextId
  const chatContext = chatKey ? getChatContext(chatKey) : undefined
  const status = request
    ? featureRequestStatusView(request.status)
    : requestId
      ? undefined
      : PROCESS_STOP_CAUSE_SENDING
  return {
    state: delivered ? 'delivered' : 'waiting',
    projectId,
    projectTitle,
    heading: delivered ? COPY.delivered : COPY.waiting(projectTitle),
    detail: delivered ? COPY.deliveredDetail(projectTitle) : COPY.waitingDetail,
    pending: !held,
    request: {
      title: request?.title ?? cause.missing,
      ...(status ? { status: { label: status.label, tone: status.tone } } : {}),
      ...(requestId
        ? { opens: featureRequestChatContext({ id: requestId, targetProjectId: projectId }) }
        : {}),
    },
    ...(chatContext ? { chat: { label: COPY.openChat(projectTitle), opens: chatContext } } : {}),
  }
}
