import { useEffect, useState } from 'react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useApi } from '../api/ApiContext'
import { getChat, type ChatContext } from '../api/generated'
import { deploymentFixerText } from '../utils/deployment'
import {
  DEPLOYMENT_CHATS_UPDATED_EVENT,
  DEPLOYMENT_FIXER_LINES,
} from '../utils/deploymentConstants'

/**
 * What the agent fixing a step says as it works: its run's own chat, read
 * when it starts and again each time the chat changes, its last messages as
 * text. Undefined until there is something to show.
 */
export function useDeploymentFixerTranscript(
  projectId: string,
  agentRunId: string | undefined,
): string | undefined {
  const { ws } = useApi()
  const [text, setText] = useState<string | undefined>(undefined)

  useEffect(() => {
    setText(undefined)
    if (!agentRunId) return
    const context = { type: 'AGENT_RUN_TASK', projectId, agentRunId } as ChatContext
    const key = getChatContextKey(context)
    let gone = false
    const read = () =>
      void getChat({ body: { context }, throwOnError: true })
        .then(({ data }) => {
          if (gone) return
          const said = deploymentFixerText(
            (data as { messages?: Array<{ role?: string; content?: unknown }> }).messages,
            DEPLOYMENT_FIXER_LINES,
          )
          setText(said || undefined)
        })
        .catch(() => {})
    read()
    const off = ws.on<{ context?: ChatContext }>(DEPLOYMENT_CHATS_UPDATED_EVENT, (data) => {
      if (data?.context && getChatContextKey(data.context) === key) read()
    })
    return () => {
      gone = true
      off()
    }
  }, [ws, projectId, agentRunId])

  return text
}
