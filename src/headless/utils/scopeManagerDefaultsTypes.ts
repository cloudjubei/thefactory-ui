import type {
  ProcessManagerSettings,
  ProcessManagerSettingsInput,
  ProcessRunModel,
  WorkQueueScope,
} from 'thefactory-tools/types'

import type { LaunchManagerPick } from './launchManagerTypes'

/** A scope's manager defaults as its route answers: its own, and what applies there. */
export interface ScopeManagerDefaults {
  scope: WorkQueueScope
  defaults: ProcessManagerSettingsInput
  effective: ProcessManagerSettings
}

/** What the person picked for a scope's manager defaults: the launch card's pick, and the fallback model; `null` clears it. */
export interface ScopeManagerDefaultsPick extends LaunchManagerPick {
  fallbackModel?: ProcessRunModel | null
}
