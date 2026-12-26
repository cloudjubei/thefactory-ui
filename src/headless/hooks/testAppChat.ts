import { openProcessGroupRunChat, openProcessRunChat, type ChatContext } from '../api'
import { resolveProcessRunChatRoot } from '../utils/processRunChatRoot'
import { TEST_SESSION_COPY } from '../utils/testSessionViewConstants'
import { readProcessRunTreeLink } from './useProcessRunChat'

/**
 * Open the chat the app of a run's test goes beside, as the backend picks it: the group run's when
 * the session is its (`key` is then no run's own), else the chat of the run, or of the one above a
 * nested run.
 */
export async function openTestAppChat(runId: string, key: string): Promise<ChatContext> {
  if (key !== runId) {
    const { data } = await openProcessGroupRunChat({
      path: { groupRunId: key },
      throwOnError: true,
    })
    return data.context as ChatContext
  }
  const run = await readProcessRunTreeLink(runId)
  const root = run && (await resolveProcessRunChatRoot(run, readProcessRunTreeLink))
  if (!root) throw new Error(TEST_SESSION_COPY.openFailed)
  const { data } = await openProcessRunChat({ path: { runId: root.id }, throwOnError: true })
  return data.context as ChatContext
}
