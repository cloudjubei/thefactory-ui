import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import type {
  ProcessManagerAutonomy,
  ProcessManagerSettings,
  ProcessManagerSettingsInput,
  WorkQueueScope,
} from 'thefactory-tools/types'

import { readEffectiveManagerDefaults } from '../api/managerDefaultsApi'
import {
  launchManagerMetadata,
  launchManagerModelOf,
  launchManagerModelSlotOf,
  launchManagerView,
} from '../utils/launchManager'
import { LAUNCH_MANAGER_OVERSEER_SCOPE } from '../utils/launchManagerConstants'
import type {
  LaunchManagerMetadata,
  LaunchManagerView,
  ProcessManagerLimitKey,
} from '../utils/launchManagerTypes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import { useLaunchAgentPick } from './useLaunchAgentPick'

export type UseLaunchManager = {
  view: LaunchManagerView
  /** The slot the host's model chip draws the manager's model with. */
  modelSlot: LaunchModelChipSlot
  /** What the launch sends of its manager. */
  metadata: LaunchManagerMetadata
  onLimit: (key: ProcessManagerLimitKey, text: string) => void
  onAutonomy: (autonomy: ProcessManagerAutonomy) => void
}

/**
 * A launch card's manager: the scope's defaults read once, the agent's ask,
 * and what the person picks — its model through the host's chip, its limits
 * and how far it goes. Every launch card on every client keeps it this way.
 */
export function useLaunchManager({
  scope,
  asked,
  runSlot,
}: {
  /** Where the run starts; the Overseer's defaults when the card does not know. */
  scope?: WorkQueueScope
  asked?: ProcessManagerSettingsInput
  /** The run's own model chip, which the manager runs on unless something names its own. */
  runSlot: LaunchModelChipSlot
}): UseLaunchManager {
  const scopeKey = JSON.stringify(scope ?? LAUNCH_MANAGER_OVERSEER_SCOPE)
  const [defaults, setDefaults] = useState<ProcessManagerSettings>(DEFAULT_PROCESS_MANAGER_SETTINGS)
  useEffect(() => {
    let live = true
    readEffectiveManagerDefaults(JSON.parse(scopeKey) as WorkQueueScope)
      .then((read) => {
        if (live) setDefaults(read)
      })
      .catch(() => {
        if (live) setDefaults(DEFAULT_PROCESS_MANAGER_SETTINGS)
      })
    return () => {
      live = false
    }
  }, [scopeKey])
  const { pick: modelPick, slot: ownSlot } = useLaunchAgentPick()
  const [limits, setLimits] = useState<Partial<Record<ProcessManagerLimitKey, string>>>({})
  const [autonomy, setAutonomy] = useState<ProcessManagerAutonomy | undefined>(undefined)
  const pick = useMemo(
    () => ({ model: modelPick, limits, ...(autonomy ? { autonomy } : {}) }),
    [modelPick, limits, autonomy],
  )
  const runModel = launchManagerModelOf({
    api: runSlot.api,
    ...(runSlot.cli ? { cli: runSlot.cli } : {}),
    ...(runSlot.model ? { model: runSlot.model } : {}),
    ...(runSlot.effort ? { effort: runSlot.effort } : {}),
  })
  const view = launchManagerView({
    ...(asked ? { asked } : {}),
    defaults,
    pick,
    ...(runModel ? { runModel } : {}),
  })
  return {
    view,
    modelSlot: launchManagerModelSlotOf(ownSlot, view.model, runSlot),
    metadata: launchManagerMetadata({ ...(asked ? { asked } : {}), pick }),
    onLimit: (key, text) => setLimits((was) => ({ ...was, [key]: text })),
    onAutonomy: setAutonomy,
  }
}
