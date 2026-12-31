// The agent a launch card's chip picks for one run: the API, a CLI and its
// login, a model, an effort — carried on the decision, never written back to the chat.

import type { ChatChipCliOverrides } from './modelChipTypes'
import { NO_LAUNCH_AGENT_PICK } from './launchAgentPickConstants'
import type {
  LaunchAgentAsked,
  LaunchAgentPick,
  LaunchAgentPickMetadata,
  LaunchModelChipSlot,
  LaunchSuggestionAgent,
} from './launchAgentPickTypes'

/** The pick that names an agent whole, for a card that shows the agent it starts; none for a CLI side without a CLI. Pure. */
export function launchAgentPickOf(agent: LaunchAgentPickMetadata): LaunchAgentPick {
  if (agent.runner === 'api') return pickLaunchApi(agent.effort)
  if (!agent.cliTool) return NO_LAUNCH_AGENT_PICK
  return pickLaunchCli(agent.cliTool, agent.cliCredentialId, agent.cliModel, agent.effort)
}

/** The API for the run, at the effort given, forgetting any CLI picked before. Pure. */
export function pickLaunchApi(effort?: string): LaunchAgentPick {
  return { api: true, ...(effort ? { effort } : {}) }
}

/** A CLI for the run, at the model and effort given — that CLI's defaults when none. Pure. */
export function pickLaunchCli(
  cli: string,
  credentialId: string | undefined,
  model: string | undefined,
  effort?: string,
): LaunchAgentPick {
  return {
    api: false,
    cli,
    ...(credentialId ? { credentialId } : {}),
    ...(model ? { model } : {}),
    ...(effort ? { effort } : {}),
  }
}

/** A CLI model for the run, on the CLI already picked, else the chat's. Pure. */
export function pickLaunchModel(pick: LaunchAgentPick, model: string): LaunchAgentPick {
  return { ...pick, api: false, model }
}

/** An effort for the run, on the side picked; `undefined` drops the one picked before. Pure. */
export function pickLaunchEffort(
  pick: LaunchAgentPick,
  effort: string | undefined,
): LaunchAgentPick {
  const { effort: _before, ...rest } = pick
  return effort ? { ...rest, effort } : rest
}

/** What the decision carries: the side when one was picked, the CLI, its login, model and effort. Pure. */
export function launchAgentPickMetadata(pick: LaunchAgentPick): LaunchAgentPickMetadata {
  const effort = pick.effort ? { effort: pick.effort } : {}
  if (pick.api) return { runner: 'api', ...effort }
  return {
    ...(pick.cli ? { runner: 'cli' as const, cliTool: pick.cli } : {}),
    ...(pick.model ? { cliModel: pick.model } : {}),
    ...(pick.cli && pick.credentialId ? { cliCredentialId: pick.credentialId } : {}),
    ...effort,
  }
}

/** Which side the run works on: the one picked, else `fallback` — the agent's or the chat's. Pure. */
export function launchAgentPickRunner(
  pick: LaunchAgentPick,
  fallback: 'api' | 'cli',
): 'api' | 'cli' {
  if (pick.api) return 'api'
  return pick.cli ? 'cli' : fallback
}

/**
 * The CLI agent a launch's suggested setup is asked of: the one picked on the card,
 * else the one the agent asked for — the picked CLI never takes the agent's sign-in
 * or model for another. None when the API is picked. Pure.
 */
export function launchAgentPickSuggestionAgent(
  pick: LaunchAgentPick,
  asked: LaunchAgentAsked,
): LaunchSuggestionAgent {
  if (pick.api) return {}
  const cliTool = pick.cli ?? asked.cliTool
  const model = pick.model ?? (pick.cli ? undefined : asked.cliModel)
  const cliCredentialId = pick.cli ? pick.credentialId : asked.cliCredentialId
  return {
    ...(cliTool ? { cliTool } : {}),
    ...(model ? { model } : {}),
    ...(cliCredentialId ? { cliCredentialId } : {}),
  }
}

/**
 * What a launch card's model chip shows: the person's pick, else the agent the
 * launch asks for — a story's Run asks for the person's own, an agent's card
 * for the one it named — else the chat's. Its pickers are the slot's. Pure.
 */
export function launchModelChipSlotOf(
  slot: LaunchModelChipSlot,
  asked: LaunchAgentAsked & Pick<LaunchAgentPickMetadata, 'runner'>,
): LaunchModelChipSlot {
  if (slot.api || slot.cli !== undefined || slot.model !== undefined) return slot
  if (asked.runner === 'api') return { ...slot, api: true }
  if (!asked.cliTool) return slot
  return { ...slot, cli: asked.cliTool, model: asked.cliModel }
}

/** What a launch slot hands the app's model chip: it chooses for that agent, never for the chat it is read through. Pure. */
export function launchModelChipOverrides(slot: LaunchModelChipSlot): ChatChipCliOverrides & {
  note?: string
  defaultOpen?: boolean
} {
  return {
    overrideModel: slot.model,
    onOverrideModel: slot.onPick,
    overrideCli: slot.cli,
    onOverrideCli: slot.onPickCli,
    overrideApi: slot.api,
    onOverrideApi: slot.onPickApi,
    overrideEffort: slot.effort,
    onOverrideEffort: slot.onPickEffort,
    ...(slot.login ? { overrideLogin: slot.login } : {}),
    ...(slot.apiModel ? { overrideApiModel: slot.apiModel } : {}),
    ...(slot.note ? { note: slot.note } : {}),
    ...(slot.startsOpen ? { defaultOpen: true } : {}),
  }
}
