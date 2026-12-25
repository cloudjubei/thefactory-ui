import { useMemo, useState } from 'react'

import {
  pickLaunchApi,
  pickLaunchCli,
  pickLaunchEffort,
  pickLaunchModel,
} from '../utils/launchAgentPick'
import { NO_LAUNCH_AGENT_PICK } from '../utils/launchAgentPickConstants'
import type { LaunchAgentPick, LaunchModelChipSlot } from '../utils/launchAgentPickTypes'

/**
 * The agent a launch card picks for its run, and the slot it hands the host's
 * model chip. Every launch card — a story's, a group's, on every client —
 * keeps its pick this way, so the chat's own agent is never touched. A card
 * that names its agent whole hands it as `own`: it is the pick until the person
 * makes one, and what they then change is changed on it.
 */
export function useLaunchAgentPick(own: LaunchAgentPick = NO_LAUNCH_AGENT_PICK): {
  pick: LaunchAgentPick
  slot: LaunchModelChipSlot
} {
  const [picked, setPicked] = useState<LaunchAgentPick>()
  const pick = picked ?? own
  const slot = useMemo<LaunchModelChipSlot>(
    () => ({
      model: pick.model,
      onPick: (model) => setPicked((p) => pickLaunchModel(p ?? own, model)),
      cli: pick.cli,
      onPickCli: (cli, credentialId, model) => setPicked(pickLaunchCli(cli, credentialId, model)),
      api: pick.api,
      onPickApi: () => setPicked(pickLaunchApi()),
      effort: pick.effort,
      onPickEffort: (effort) => setPicked((p) => pickLaunchEffort(p ?? own, effort)),
    }),
    [pick, own],
  )
  return { pick, slot }
}
