import { APP_NOTE_TOOL_NAMES } from 'thefactory-tools/constants'
import type { AgentTurn } from './agentDrivingTypes'
import type { ChatMessageLike } from './chatTypes'
import { cleanCliToolName } from './cliRunner'
import type { RemoteBrowserAgentActivity } from './remoteBrowserTypes'

const POINTING_TOOLS: ReadonlySet<string> = new Set(APP_NOTE_TOOL_NAMES)
const WAITING_RESULTS: ReadonlySet<string> = new Set(['require_confirmation', 'pending'])

/** Whether a tool call, by the name an API or CLI chat stores, is one of the pointing tools. */
export function isPointingToolName(name: string): boolean {
  return POINTING_TOOLS.has(cleanCliToolName(name))
}

function isStep(message: ChatMessageLike): boolean {
  if (message.toolCall) return true
  if (message.role !== 'assistant') return false
  const content = message.content.trim()
  return content !== '' && content !== message.thinking?.trim()
}

function latestStepPoints(messages: readonly ChatMessageLike[]): boolean {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message.role === 'user') return false
    if (!isStep(message)) continue
    const call = message.toolCall
    if (!call || !isPointingToolName(call.name)) return false
    return !call.awaitingDecision && !WAITING_RESULTS.has(message.toolResult?.type ?? '')
  }
  return false
}

/**
 * Whether the chat's agent drives its page now: its turn runs, nothing waits on the person, and
 * either it acts on a page (`activity` started) or its latest step in the turn is a pointing call.
 * Another tool call, a question, text to the person or the turn ending each end the driving.
 */
export function agentDriving(
  turn: Pick<AgentTurn, 'running' | 'waitingOnPerson'>,
  messages: readonly ChatMessageLike[],
  activity?: RemoteBrowserAgentActivity | null,
): boolean {
  if (!turn.running || turn.waitingOnPerson) return false
  if (activity?.phase === 'start') return true
  return latestStepPoints(messages)
}
