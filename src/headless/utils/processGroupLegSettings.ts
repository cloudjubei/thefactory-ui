import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'
import {
  isProcessGroupOnBranch,
  processGroupLegBaseChangeRefusal,
  processGroupLegWithBase,
} from 'thefactory-tools/utils'

import type {
  ProcessGroupLegBaseChange,
  ProcessGroupLegSettingsForm,
  ProcessGroupLegSettingsView,
} from './processGroupLegSettingsTypes'

/** Whether a leg's base and stacking can be changed now: no run of it is going. Pure. */
export function processGroupLegSettable(group: ProcessGroupRun, leg: ProcessGroupLeg): boolean {
  return !processGroupLegBaseChangeRefusal(group, leg.id, { stackAfter: null })
}

/**
 * A leg's settings as its form starts: its base branch and the leg it stacks
 * on now, and — in a group run that builds on branches — the earlier legs of
 * its project it may stack on. Pure.
 */
export function processGroupLegSettingsView(
  group: ProcessGroupRun,
  leg: ProcessGroupLeg,
): ProcessGroupLegSettingsView {
  const index = group.legs.findIndex((l) => l.id === leg.id)
  const stackOptions = isProcessGroupOnBranch(group)
    ? group.legs
        .slice(0, Math.max(index, 0))
        .filter((l) => l.projectId === leg.projectId)
        .map((l) => ({ legId: l.id, label: l.title }))
    : []
  return { baseBranch: leg.baseBranch ?? '', stackAfter: leg.stackAfter ?? '', stackOptions }
}

/**
 * The change a leg's settings form asks for, against where it started: only
 * what differs, an emptied field cleared. `undefined` when nothing differs. Pure.
 */
export function processGroupLegSettingsChange(
  view: ProcessGroupLegSettingsView,
  form: ProcessGroupLegSettingsForm,
): ProcessGroupLegBaseChange | undefined {
  const base = form.baseBranch.trim()
  const change: ProcessGroupLegBaseChange = {
    ...(base !== view.baseBranch ? { baseBranch: base || null } : {}),
    ...(form.stackAfter !== view.stackAfter ? { stackAfter: form.stackAfter || null } : {}),
  }
  return Object.keys(change).length > 0 ? change : undefined
}

/** The group run as it will read once this leg's change is saved — shown at once, before the server answers. Pure. */
export function processGroupWithLegBase(
  group: ProcessGroupRun,
  legId: string,
  change: ProcessGroupLegBaseChange,
): ProcessGroupRun {
  return {
    ...group,
    legs: group.legs.map((l) => (l.id === legId ? processGroupLegWithBase(l, change) : l)),
  }
}
