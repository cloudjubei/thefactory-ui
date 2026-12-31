import type { CliReasoningEffort } from '../api'
import type { LaunchAgentOwnPick } from './launchAgentPickTypes'

/** An LLM config as a model chip reads it. */
export type ModelChipConfigLike = {
  provider?: string
  model?: string
}

/** What a model chip is showing for. */
export type ModelChipLabelInput = {
  /** The provider the caller names, ahead of the active config's. */
  provider?: string
  /** The model id the caller names — a CLI model id when {@link useCli}. */
  model?: string
  activeConfig?: ModelChipConfigLike | null
  /** The chat runs on a CLI agent rather than an API model. */
  useCli?: boolean
  activeCli?: string | null
  /** Models with labels, to name {@link model} by its label rather than its id. */
  cliModels?: readonly { id: string; label?: string }[]
  /** The chip opens a picker: an empty one invites a choice instead of saying "unknown". */
  editable?: boolean
  /** The CLI's sign-in needs renewing — said in the title. */
  reauthMessage?: string
  /** The chip is switched off: it names no model at all. */
  off?: boolean
}

/** A chip that can be switched off — a model for a job that may run on none: whether it is, and how to. */
export type ModelChipOff = {
  selected: boolean
  onPick: () => void
}

/** A model chip's two lines and the whole of what it shows, for its tooltip and accessible label. */
export type ModelChipLabel = {
  provider: string
  model: string
  title: string
}

/** What a chat's model chip reads to show its CLI side: the chat's binding, the clients' CLI settings, and a run's own picks. */
export type ChatChipCliInput = {
  /** The chat's CLI binding, when it runs on one. */
  cliRunner?: { tool: string; model?: string; credentialId?: string } | null
  activeCli: string | null
  activeCliCredentialId: string | null
  defaultModel: Readonly<Record<string, string | undefined>>
  /** The model picked for a run about to start, shown in place of the chat's. */
  overrideModel?: string
  /** The CLI picked for a run about to start, shown in place of the chat's. */
  overrideCli?: string
  /** The API was picked for a run about to start, over the chat's CLI. */
  overrideApi?: boolean
  /** The login an agent keeps for itself, over the chat's. */
  overrideLogin?: string
}

/** The CLI side a chat's model chip shows. */
export type ChatChipCliSelection = {
  useCli: boolean
  selectedCli: string | null
  selectedCliModelId: string | undefined
  credentialId: string | undefined
}

/** An LLM config as a chip lists it. */
export type ModelChipApiConfig = { id: string; name?: string; provider?: string; model?: string }

/** What a chat's model chip reads to show its API side: the chat's own models, and those runs work on. */
export type ChatChipApiInput<C extends ModelChipApiConfig = ModelChipApiConfig> = {
  activeConfig: C | null
  recents: C[]
  configs: C[]
  /** Picks the chat's own API model. */
  onPick: (id: string) => void
  /** The API model runs work on. */
  runConfig: C | null
  runRecents: C[]
  /** Picks the API model runs work on. */
  onPickRunConfig: (id: string) => void
  /** Reports the API for the run the chip chooses for. */
  onOverrideApi?: () => void
  /** The model an agent keeps for itself, over the one runs work on. */
  own?: LaunchAgentOwnPick
}

/** The API side a chat's model chip shows, and what a pick there does. */
export type ChatChipApiSide<C extends ModelChipApiConfig = ModelChipApiConfig> = {
  activeConfig: C | null
  recents: C[]
  configs: C[]
  onPick: (id: string) => void
}

/** A chat chip's run picks, when it chooses for a run about to start rather than for the chat. */
export type ChatChipCliOverrides = {
  /** Show THIS model instead of the chat's, without changing the chat. */
  overrideModel?: string | undefined
  /** Picking a model calls this instead of re-binding the chat's runner. */
  onOverrideModel?: (modelId: string) => void
  /** Show THIS CLI instead of the chat's, without changing the chat. */
  overrideCli?: string | undefined
  /** Picking a CLI calls this instead of re-binding the chat's runner. */
  onOverrideCli?: (cli: string, credentialId: string | undefined, model: string | undefined) => void
  /** The API was picked for the run, over the chat's CLI. */
  overrideApi?: boolean
  /** Switching to the API calls this instead of detaching the chat's runner. */
  onOverrideApi?: () => void
  /** Show THIS effort instead of the chat's, without changing the chat. */
  overrideEffort?: string | undefined
  /** Picking an effort calls this instead of changing the chat's. */
  onOverrideEffort?: (effort: CliReasoningEffort | undefined) => void
  /** The login an agent keeps for itself: shown instead of the chat's, with every stored one to pick from. */
  overrideLogin?: LaunchAgentOwnPick
  /** The stored API model an agent keeps for itself: a pick then never changes the one the person's runs use. */
  overrideApiModel?: LaunchAgentOwnPick
}
