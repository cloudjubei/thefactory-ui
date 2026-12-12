import type { ProcessManagerSettingsInput, ProcessRunModel } from 'thefactory-tools/types'

import { launchManagerMetadata } from './launchManager'
import { runModelShortLabel } from './runModelChange'
import { SCOPE_MANAGER_DEFAULTS_COPY } from './scopeManagerDefaultsConstants'
import type { ScopeManagerDefaultsPick } from './scopeManagerDefaultsTypes'

/**
 * What a scope's manager defaults are saved as: its own, with each pick over
 * them as a launch card sends it — an emptied limit dropping what was set —
 * and the fallback model picked, `null` clearing it. Pure.
 */
export function scopeManagerDefaultsBody(
  own: ProcessManagerSettingsInput,
  pick: ScopeManagerDefaultsPick,
): ProcessManagerSettingsInput {
  const { fallbackModel: _kept, ...rest } = own
  const picked = launchManagerMetadata({ asked: rest, pick }).manager ?? {}
  const fallbackModel = pick.fallbackModel === undefined ? own.fallbackModel : pick.fallbackModel
  return { ...picked, ...(fallbackModel ? { fallbackModel } : {}) }
}

/** The fallback model in a line, or that none is set. Pure. */
export function scopeManagerFallbackLabel(model: ProcessRunModel | undefined): string {
  return model
    ? SCOPE_MANAGER_DEFAULTS_COPY.fallbackLine(runModelShortLabel(model))
    : SCOPE_MANAGER_DEFAULTS_COPY.noFallback
}
