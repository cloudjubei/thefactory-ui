import type { SlackThreadKnowledgeBody, SlackThreadSaved } from '../utils/slackThreadKnowledgeTypes'
import { client } from './generated/client.gen'

/** Keep a Slack thread in a group project's knowledge, with a story beside it when asked. */
export async function saveSlackThreadToKnowledge(
  groupId: string,
  body: SlackThreadKnowledgeBody,
): Promise<SlackThreadSaved> {
  const { data } = await client.post({
    url: `/api/v1/groups/${encodeURIComponent(groupId)}/slack-thread-knowledge`,
    body,
    headers: { 'Content-Type': 'application/json' },
    throwOnError: true,
  })
  return data as SlackThreadSaved
}
