import type { GroupSignOffData } from '../utils/groupSignOffTypes'
import type { TicketFeedbackAskBody, TicketFeedbackData } from '../utils/ticketFeedbackTypes'
import { client } from './generated/client.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const feedbackUrl = (groupRunId: string): string =>
  `/api/v1/process-group-runs/${encodeURIComponent(groupRunId)}/ticket-feedback`

/** What colleagues wrote back on a group run's posted ticket update. Written by hand until the SDK is generated from this route. */
export async function readTicketFeedback(groupRunId: string): Promise<TicketFeedbackData> {
  const { data } = await client.get({ url: feedbackUrl(groupRunId), throwOnError: true })
  return data as TicketFeedbackData
}

/** Send one repo back with a piece of feedback; the answer is the group sign-off. */
export async function askForTicketFeedbackChanges(
  groupRunId: string,
  body: TicketFeedbackAskBody,
): Promise<GroupSignOffData> {
  const { data } = await client.post({
    url: `${feedbackUrl(groupRunId)}/ask-for-changes`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as GroupSignOffData
}
