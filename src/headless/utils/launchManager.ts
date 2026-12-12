import { processManagerSettingsProblem } from 'thefactory-tools/utils'
import type {
  ProcessManagerAutonomy,
  ProcessManagerLimitKey,
  ProcessManagerLimits,
  ProcessManagerSettingsInput,
  ProcessRunModel,
} from 'thefactory-tools/types'

import type { LaunchAgentPick, LaunchModelChipSlot } from './launchAgentPickTypes'
import {
  LAUNCH_MANAGER_COPY,
  LAUNCH_MANAGER_LIMIT_KEYS,
  LAUNCH_MANAGER_LIMIT_LABELS,
} from './launchManagerConstants'
import type {
  LaunchManagerLimitFieldView,
  LaunchManagerMetadata,
  LaunchManagerMetadataInput,
  LaunchManagerView,
  LaunchManagerViewInput,
} from './launchManagerTypes'
import { LAUNCH_CAP_MINUTE_MS } from './processLaunchCapsConstants'
import { processManagerSummary } from './processManagerView'
import { runModelShortLabel } from './runModelChange'

const inMinutes = (key: ProcessManagerLimitKey): boolean => key === 'wallClockMs'

const LIMIT_ERRORS: Record<ProcessManagerLimitKey, string> = {
  turns: LAUNCH_MANAGER_COPY.invalidWhole,
  spendUsd: LAUNCH_MANAGER_COPY.invalidAmount,
  wallClockMs: LAUNCH_MANAGER_COPY.invalidMinutes,
  questions: LAUNCH_MANAGER_COPY.invalidWhole,
}

function textOf(key: ProcessManagerLimitKey, stored: number | undefined): string {
  if (stored === undefined) return ''
  return String(inMinutes(key) ? stored / LAUNCH_CAP_MINUTE_MS : stored)
}

/** What a field's text stores, `undefined` when empty, `NaN` when it is not a limit. */
function storedOf(key: ProcessManagerLimitKey, text: string): number | undefined {
  const typed = text.trim()
  if (typed === '') return undefined
  const value = Number(typed)
  const whole = key !== 'spendUsd'
  const fits = Number.isFinite(value) && value > 0 && (!whole || Number.isInteger(value))
  if (!fits) return Number.NaN
  return inMinutes(key) ? value * LAUNCH_CAP_MINUTE_MS : value
}

/** The manager settings an agent's launch ask names, when they are settings. Pure. */
export function launchManagerAsked(args: unknown): ProcessManagerSettingsInput | undefined {
  if (typeof args !== 'object' || args === null) return undefined
  const asked = (args as { manager?: unknown }).manager
  if (asked === undefined || processManagerSettingsProblem(asked) !== undefined) return undefined
  return asked as ProcessManagerSettingsInput
}

/** The model picked for the manager: the API or a CLI with its model and effort; nothing until one is picked. Pure. */
export function launchManagerModelOf(pick: LaunchAgentPick): ProcessRunModel | undefined {
  const effort = pick.effort ? { effort: pick.effort } : {}
  if (pick.api) return { runner: 'api', ...effort }
  if (!pick.cli) return undefined
  return { runner: 'cli', cli: pick.cli, ...(pick.model ? { model: pick.model } : {}), ...effort }
}

function limitFieldOf(
  key: ProcessManagerLimitKey,
  asked: number | undefined,
  fallback: number,
  typed: string | undefined,
): LaunchManagerLimitFieldView {
  const text = typed ?? textOf(key, asked)
  const stored = storedOf(key, text)
  return {
    key,
    ...LAUNCH_MANAGER_LIMIT_LABELS[key],
    text,
    placeholder:
      asked !== undefined && typed === undefined
        ? LAUNCH_MANAGER_COPY.askedPlaceholder(textOf(key, asked))
        : LAUNCH_MANAGER_COPY.defaultPlaceholder(textOf(key, fallback)),
    ...(stored !== undefined && Number.isNaN(stored) ? { error: LIMIT_ERRORS[key] } : {}),
  }
}

/** The limits as they would apply: each typed one, else what it starts from. */
function limitsShown(
  fields: readonly LaunchManagerLimitFieldView[],
  starts: ProcessManagerLimits,
): ProcessManagerLimits {
  const shown = { ...starts }
  for (const field of fields) {
    const stored = storedOf(field.key, field.text)
    if (stored !== undefined && !Number.isNaN(stored)) shown[field.key] = stored
  }
  return shown
}

/**
 * A launch card's manager: the chip's "Manager · model" and the limits and
 * autonomy it unfolds to — each the person's pick, else the agent's ask, else
 * the scope's defaults; the model last the run's own. Pure.
 */
export function launchManagerView({
  asked,
  defaults,
  pick,
  runModel,
}: LaunchManagerViewInput): LaunchManagerView {
  const model = asked?.model ?? defaults.model
  const shownModel = launchManagerModelOf(pick.model) ?? model ?? runModel
  const autonomy: ProcessManagerAutonomy = pick.autonomy ?? asked?.autonomy ?? defaults.autonomy
  const limits = LAUNCH_MANAGER_LIMIT_KEYS.map((key) =>
    limitFieldOf(key, asked?.limits?.[key], defaults.limits[key], pick.limits[key]),
  )
  const starts = Object.fromEntries(
    LAUNCH_MANAGER_LIMIT_KEYS.map((key) => [key, asked?.limits?.[key] ?? defaults.limits[key]]),
  ) as unknown as ProcessManagerLimits
  return {
    label: LAUNCH_MANAGER_COPY.chip(
      shownModel ? runModelShortLabel(shownModel) : LAUNCH_MANAGER_COPY.runModel,
    ),
    ...(model ? { model } : {}),
    autonomy,
    limits,
    summary: processManagerSummary(autonomy, limitsShown(limits, starts)),
    valid: limits.every((field) => !field.error),
  }
}

/**
 * What a launch sends of its manager: the agent's ask with the person's picks
 * over it — an emptied limit drops what was asked — or nothing, so the scope's
 * defaults apply. Pure.
 */
export function launchManagerMetadata({
  asked,
  pick,
}: LaunchManagerMetadataInput): LaunchManagerMetadata {
  const model = launchManagerModelOf(pick.model) ?? asked?.model
  const limits: Partial<ProcessManagerLimits> = { ...asked?.limits }
  for (const key of LAUNCH_MANAGER_LIMIT_KEYS) {
    const typed = pick.limits[key]
    if (typed === undefined) continue
    const stored = storedOf(key, typed)
    if (stored === undefined || Number.isNaN(stored)) delete limits[key]
    else limits[key] = stored
  }
  const autonomy = pick.autonomy ?? asked?.autonomy
  const manager: ProcessManagerSettingsInput = {
    ...(model ? { model } : {}),
    ...(Object.keys(limits).length > 0 ? { limits } : {}),
    ...(autonomy ? { autonomy } : {}),
  }
  return Object.keys(manager).length > 0 ? { manager } : {}
}

/**
 * What the manager's model chip shows: its own pick once there is one, else
 * the model it starts from, else the run's chip — always with the manager's
 * pickers. Pure.
 */
export function launchManagerModelSlotOf(
  own: LaunchModelChipSlot,
  starts: ProcessRunModel | undefined,
  run: LaunchModelChipSlot,
): LaunchModelChipSlot {
  if (own.api || own.cli !== undefined || own.model !== undefined) return own
  if (!starts) return { ...own, api: run.api, cli: run.cli, model: run.model, effort: run.effort }
  if (starts.runner === 'api' || !starts.cli) {
    return { ...own, api: true, effort: starts.effort }
  }
  return { ...own, cli: starts.cli, model: starts.model, effort: starts.effort }
}
