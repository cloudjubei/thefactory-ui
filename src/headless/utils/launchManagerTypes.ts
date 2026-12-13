import type {
  ProcessManagerAutonomy,
  ProcessManagerLimitKey,
  ProcessManagerSettings,
  ProcessManagerSettingsInput,
  ProcessRunModel,
} from 'thefactory-tools/types'

import type { LaunchAgentPick, LaunchModelChipSlot } from './launchAgentPickTypes'
import type { LaunchLimitFieldView } from './processLaunchCapsTypes'

/** What the person typed in each of the manager's limits, empty included. */
export type LaunchManagerLimitsTyped = Partial<Record<ProcessManagerLimitKey, string>>

/** What a person picked for a run's manager on its launch card; nothing picked keeps what it starts from. */
export type LaunchManagerPick = {
  model: LaunchAgentPick
  limits: LaunchManagerLimitsTyped
  autonomy?: ProcessManagerAutonomy
}

/** One of the manager's limits as the launch card's field shows it. */
export type LaunchManagerLimitFieldView = LaunchLimitFieldView & { key: ProcessManagerLimitKey }

/** Where a launch card's manager starts from, and what the person picked. */
export type LaunchManagerViewInput = {
  /** What the agent's launch ask named. */
  asked?: ProcessManagerSettingsInput
  /** The scope's defaults as they apply: its own, the Overseer's, then the built-in ones. */
  defaults: ProcessManagerSettings
  pick: LaunchManagerPick
  /** What the run's agents run on, which the manager runs on when nothing names its own. */
  runModel?: ProcessRunModel
}

/** A launch card's manager chip and what it unfolds to. */
export type LaunchManagerView = {
  /** "Manager · Opus 5.5". */
  label: string
  /** The model it starts from when none is picked for it; absent, the run's own. */
  model?: ProcessRunModel
  autonomy: ProcessManagerAutonomy
  limits: LaunchManagerLimitFieldView[]
  /** How far it goes and its limits, in one line. */
  summary: string
  /** Every limit typed can be sent. */
  valid: boolean
}

/** What a launch card sends of its manager: what was asked, with the person's picks over it. */
export type LaunchManagerMetadataInput = {
  asked?: ProcessManagerSettingsInput
  pick: LaunchManagerPick
}

export type LaunchManagerMetadata = { manager?: ProcessManagerSettingsInput }

/** The fallback model row the manager chip shows where its defaults are kept: the slot, its line, and clearing it. */
export type LaunchManagerFallbackRow = {
  slot: LaunchModelChipSlot
  line: string
  onClear?: () => void
}
