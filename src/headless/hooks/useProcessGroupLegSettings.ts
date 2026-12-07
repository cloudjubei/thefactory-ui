import { useCallback, useMemo, useState } from 'react'
import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'

import {
  processGroupLegSettingsChange,
  processGroupLegSettingsView,
} from '../utils/processGroupLegSettings'
import type {
  ProcessGroupLegBaseChange,
  ProcessGroupLegSettingsForm,
  ProcessGroupLegSettingsView,
} from '../utils/processGroupLegSettingsTypes'

export type UseProcessGroupLegSettings = {
  view: ProcessGroupLegSettingsView
  form: ProcessGroupLegSettingsForm
  setBaseBranch: (value: string) => void
  setStackAfter: (value: string) => void
  /** Whether saving would change anything. */
  canSave: boolean
  /** Save and close at once: the leg shows the change before the server answers, put back if refused. */
  save: () => void
}

/** A leg's settings form: its base branch and the leg it stacks on, saved as only what changed. */
export function useProcessGroupLegSettings(
  group: ProcessGroupRun,
  leg: ProcessGroupLeg,
  setLegBase: (legId: string, change: ProcessGroupLegBaseChange) => Promise<boolean>,
  onClose: () => void,
): UseProcessGroupLegSettings {
  const view = useMemo(() => processGroupLegSettingsView(group, leg), [group, leg])
  const [form, setForm] = useState<ProcessGroupLegSettingsForm>({
    baseBranch: view.baseBranch,
    stackAfter: view.stackAfter,
  })
  const change = processGroupLegSettingsChange(view, form)
  const save = useCallback(() => {
    if (!change) return
    onClose()
    void setLegBase(leg.id, change)
  }, [change, leg.id, onClose, setLegBase])
  return {
    view,
    form,
    setBaseBranch: (baseBranch) => setForm((f) => ({ ...f, baseBranch })),
    setStackAfter: (stackAfter) => setForm((f) => ({ ...f, stackAfter })),
    canSave: change !== undefined,
    save,
  }
}
