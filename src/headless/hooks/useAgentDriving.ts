import { useMemo } from 'react'
import { agentDriving } from '../utils/agentDriving'
import type { AgentTurn } from '../utils/agentDrivingTypes'
import type { ChatMessageLike } from '../utils/chatTypes'
import { cliTranscriptToMessages } from '../utils/cliRunner'
import type { RemoteBrowserAgentActivity } from '../utils/remoteBrowserTypes'
import { useCliRunArtifact } from './useCliRunArtifact'

/**
 * Whether the chat's agent drives its page now (see `agentDriving`): read off the chat's messages,
 * and off the CLI run taking the turn when a CLI agent takes it, whose steps are not in the chat yet.
 */
export function useAgentDriving(
  turn: AgentTurn,
  messages: readonly ChatMessageLike[],
  activity: RemoteBrowserAgentActivity | null | undefined,
): boolean {
  const { transcript } = useCliRunArtifact(turn.cliRunId, undefined)
  const steps = useMemo(
    () => (turn.cliRunId ? [...messages, ...cliTranscriptToMessages(transcript)] : messages),
    [turn.cliRunId, messages, transcript],
  )
  return agentDriving(turn, steps, activity)
}
