import { useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import type {
  ProcessManagerAutonomy,
  ProcessManagerLimitKey,
  ProcessManagerSettingsInput,
  ProcessRunModel,
  WorkQueueScope,
} from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import { readScopeManagerDefaults, saveScopeManagerDefaults } from '../api/managerDefaultsApi'
import {
  pickLaunchApi,
  pickLaunchCli,
  pickLaunchEffort,
  pickLaunchModel,
} from '../utils/launchAgentPick'
import type { LaunchAgentPick, LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import {
  launchManagerModelOf,
  launchManagerModelSlotOf,
  launchManagerView,
} from '../utils/launchManager'
import type { LaunchManagerLimitsTyped, LaunchManagerView } from '../utils/launchManagerTypes'
import { scopeManagerDefaultsBody, scopeManagerFallbackLabel } from '../utils/scopeManagerDefaults'
import {
  SCOPE_MANAGER_DEFAULTS_COPY,
  SCOPE_MANAGER_DEFAULTS_SAVE_DELAY_MS,
} from '../utils/scopeManagerDefaultsConstants'
import type { ScopeManagerDefaults } from '../utils/scopeManagerDefaultsTypes'
import { useLaunchAgentPick } from './useLaunchAgentPick'

export type UseScopeManagerDefaults = {
  view: LaunchManagerView
  /** The slot the host's model chip draws the manager's model with. */
  modelSlot: LaunchModelChipSlot
  /** The slot the host's model chip draws the fallback model with. */
  fallbackSlot: LaunchModelChipSlot
  /** The fallback model in a line, or that none is set. */
  fallbackLine: string
  hasFallback: boolean
  error?: string
  onLimit: (key: ProcessManagerLimitKey, text: string) => void
  onAutonomy: (autonomy: ProcessManagerAutonomy) => void
  clearFallback: () => void
}

function slotOf(pick: LaunchAgentPick, send: (next: LaunchAgentPick) => void): LaunchModelChipSlot {
  return {
    model: pick.model,
    onPick: (model) => send(pickLaunchModel(pick, model)),
    cli: pick.cli,
    onPickCli: (cli, _credentialId, model) => send(pickLaunchCli(cli, undefined, model)),
    api: pick.api,
    onPickApi: () => send(pickLaunchApi(pick.effort)),
    effort: pick.effort,
    onPickEffort: (effort) => send(pickLaunchEffort(pick, effort)),
  }
}

/**
 * A scope's manager defaults — the model, how far it goes, its limits and the
 * fallback model a credit stop moves a run to — as the supervisor's drawer
 * edits them through the launch card's manager chip. Each pick shows at once
 * and is saved behind it, typing in a limit a moment after it stops.
 */
export function useScopeManagerDefaults(
  scope: WorkQueueScope | undefined,
): UseScopeManagerDefaults {
  const scopeKey = scope ? JSON.stringify(scope) : ''
  const [read, setRead] = useState<ScopeManagerDefaults>()
  const [error, setError] = useState<string>()
  const { pick: modelPick, slot: ownSlot } = useLaunchAgentPick()
  const [limits, setLimits] = useState<LaunchManagerLimitsTyped>({})
  const [autonomy, setAutonomy] = useState<ProcessManagerAutonomy>()
  const [fallbackPick, setFallbackPick] = useState<LaunchAgentPick>()
  const [fallbackModel, setFallbackModel] = useState<ProcessRunModel | null>()
  const edits = useRef(0)

  useEffect(() => {
    if (!scopeKey) return
    let live = true
    readScopeManagerDefaults(JSON.parse(scopeKey) as WorkQueueScope)
      .then((answer) => {
        if (live) setRead(answer)
      })
      .catch((err: unknown) => {
        if (live) setError(extractErrorMessage(err, SCOPE_MANAGER_DEFAULTS_COPY.loadFailed))
      })
    return () => {
      live = false
    }
  }, [scopeKey])

  const own: ProcessManagerSettingsInput = useMemo(() => read?.defaults ?? {}, [read])
  const pick = useMemo(
    () => ({
      model: modelPick,
      limits,
      ...(autonomy ? { autonomy } : {}),
      ...(fallbackModel !== undefined ? { fallbackModel } : {}),
    }),
    [modelPick, limits, autonomy, fallbackModel],
  )
  const body = useMemo(() => scopeManagerDefaultsBody(own, pick), [own, pick])
  const bodyKey = JSON.stringify(body)

  useEffect(() => {
    if (!scopeKey || !read || edits.current === 0) return
    const timer = setTimeout(() => {
      saveScopeManagerDefaults(JSON.parse(scopeKey) as WorkQueueScope, JSON.parse(bodyKey))
        .then(() => setError(undefined))
        .catch((err: unknown) =>
          setError(extractErrorMessage(err, SCOPE_MANAGER_DEFAULTS_COPY.saveFailed)),
        )
    }, SCOPE_MANAGER_DEFAULTS_SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [scopeKey, read, bodyKey])

  const { fallbackModel: _fallback, ...asked } = own
  const view = launchManagerView({
    asked,
    defaults: read?.effective ?? DEFAULT_PROCESS_MANAGER_SETTINGS,
    pick,
  })
  const shownFallback =
    fallbackModel === null ? undefined : (fallbackModel ?? read?.effective.fallbackModel)
  const edited =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      edits.current += 1
      set(value)
    }
  const modelSlot = launchManagerModelSlotOf(
    {
      ...ownSlot,
      onPick: edited(ownSlot.onPick),
      onPickCli: (...args) => {
        edits.current += 1
        ownSlot.onPickCli(...args)
      },
      onPickApi: () => {
        edits.current += 1
        ownSlot.onPickApi()
      },
      onPickEffort: edited(ownSlot.onPickEffort),
    },
    view.model,
    ownSlot,
  )
  const fallbackSlot = slotOf(
    fallbackPick ?? {
      api: shownFallback?.runner === 'api',
      ...(shownFallback?.cli ? { cli: shownFallback.cli } : {}),
      ...(shownFallback?.model ? { model: shownFallback.model } : {}),
      ...(shownFallback?.effort ? { effort: shownFallback.effort } : {}),
    },
    (next) => {
      const model = launchManagerModelOf(next)
      setFallbackPick(next)
      if (!model) return
      edits.current += 1
      setFallbackModel(model)
    },
  )
  return {
    view,
    modelSlot,
    fallbackSlot,
    fallbackLine: scopeManagerFallbackLabel(shownFallback),
    hasFallback: shownFallback !== undefined,
    ...(error ? { error } : {}),
    onLimit: (key, text) => {
      edits.current += 1
      setLimits((was) => ({ ...was, [key]: text }))
    },
    onAutonomy: edited(setAutonomy),
    clearFallback: () => {
      edits.current += 1
      setFallbackPick(undefined)
      setFallbackModel(null)
    },
  }
}
