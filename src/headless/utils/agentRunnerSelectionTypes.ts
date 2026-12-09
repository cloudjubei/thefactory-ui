import type { CliReasoningEffort, GetActiveRunnerKindResponse } from '../api/generated'
import type { ActivityCliModel } from '../contexts/LLMConfigsContext'

/** The agent-run choice as the server stores it: the runner, the API config, the CLI pick and the API effort runs use. */
export type AgentRunnerSelectionReply = GetActiveRunnerKindResponse

/** The CLI pick as the server keeps it. */
export type AgentRunCliPickReply = NonNullable<GetActiveRunnerKindResponse['cli']>

/** Which parts of the agent-run choice the person picked since a read of it began. */
export type AgentRunnerPicksSinceRead = {
  runnerKind: boolean
  llmConfig: boolean
  cli: boolean
  apiEffort: boolean
}

/** What a read changes; an absent field is left as it is, and a `null` means none is stored. */
export type AgentRunnerSelectionUpdate = {
  runnerKind?: 'api' | 'cli'
  llmConfigId?: string | null
  cliModel?: ActivityCliModel | null
  apiEffort?: CliReasoningEffort | null
}
