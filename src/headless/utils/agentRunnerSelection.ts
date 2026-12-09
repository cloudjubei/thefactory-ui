import type { ActivityCliModel } from '../contexts/LLMConfigsContext'
import type {
  AgentRunCliPickReply,
  AgentRunnerPicksSinceRead,
  AgentRunnerSelectionReply,
  AgentRunnerSelectionUpdate,
} from './agentRunnerSelectionTypes'

/**
 * What a read of the server's agent-run choice changes on this device: the
 * runner, the API config, the CLI pick and the API effort the server names —
 * what agent runs use, a supervisor's starts included — except a part the
 * person picked while the read was out. A failed read changes nothing. Pure.
 */
export function agentRunnerSelectionUpdate(
  reply: AgentRunnerSelectionReply | undefined,
  pickedSinceRead: AgentRunnerPicksSinceRead,
): AgentRunnerSelectionUpdate {
  if (!reply) return {}
  return {
    ...(!pickedSinceRead.runnerKind && reply.activeRunnerKind
      ? { runnerKind: reply.activeRunnerKind }
      : {}),
    ...(!pickedSinceRead.llmConfig ? { llmConfigId: reply.activeLlmConfigId ?? null } : {}),
    ...(!pickedSinceRead.cli ? { cliModel: reply.cli ? cliModelOf(reply.cli) : null } : {}),
    ...(!pickedSinceRead.apiEffort ? { apiEffort: reply.apiEffort ?? null } : {}),
  }
}

/** A CLI pick as the server keeps it, `null` to clear it. Pure. */
export function agentRunCliPickBody(model: ActivityCliModel | null): AgentRunCliPickReply | null {
  if (!model) return null
  return {
    cli: model.cli,
    ...(model.modelId ? { model: model.modelId } : {}),
    ...(model.credentialId ? { credentialId: model.credentialId } : {}),
    ...(model.effort ? { effort: model.effort } : {}),
  }
}

function cliModelOf(pick: AgentRunCliPickReply): ActivityCliModel {
  return {
    cli: pick.cli,
    ...(pick.model ? { modelId: pick.model } : {}),
    ...(pick.credentialId ? { credentialId: pick.credentialId } : {}),
    ...(pick.effort ? { effort: pick.effort } : {}),
  }
}
