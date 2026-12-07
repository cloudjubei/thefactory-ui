import {
  getProcessGroupRunTicketUpdate,
  getProcessRunTicketUpdate,
  postProcessGroupRunTicketUpdate,
  postProcessRunTicketUpdate,
  retryProcessGroupRunTicketUpdateInReviewMove,
  retryProcessRunTicketUpdateInReviewMove,
} from './generated/sdk.gen'
import type { ProcessDeliveryTarget } from '../utils/processDeliveryTypes'
import type { TicketUpdateData } from '../utils/ticketUpdateTypes'

/** The ticket update a run's or a group run's sign-off offers. */
export async function readTicketUpdate(target: ProcessDeliveryTarget): Promise<TicketUpdateData> {
  const { data } =
    target.kind === 'group'
      ? await getProcessGroupRunTicketUpdate({
          path: { groupRunId: target.groupRunId },
          throwOnError: true,
        })
      : await getProcessRunTicketUpdate({ path: { runId: target.runId }, throwOnError: true })
  return data as TicketUpdateData
}

/** Post the ticket update as the person — their own words when given; the answer says where it went. */
export async function postTicketUpdate(
  target: ProcessDeliveryTarget,
  text?: string,
): Promise<TicketUpdateData> {
  const body = { body: text !== undefined ? { text } : {} }
  const { data } =
    target.kind === 'group'
      ? await postProcessGroupRunTicketUpdate({
          path: { groupRunId: target.groupRunId },
          ...body,
          throwOnError: true,
        })
      : await postProcessRunTicketUpdate({
          path: { runId: target.runId },
          ...body,
          throwOnError: true,
        })
  return data as TicketUpdateData
}

/** Try again the move of a posted update's ticket to in review the ticket tracker refused; the answer is the update after. */
export async function retryTicketUpdateInReviewMove(
  target: ProcessDeliveryTarget,
): Promise<TicketUpdateData> {
  const { data } =
    target.kind === 'group'
      ? await retryProcessGroupRunTicketUpdateInReviewMove({
          path: { groupRunId: target.groupRunId },
          throwOnError: true,
        })
      : await retryProcessRunTicketUpdateInReviewMove({
          path: { runId: target.runId },
          throwOnError: true,
        })
  return data as TicketUpdateData
}
