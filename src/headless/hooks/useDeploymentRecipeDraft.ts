import { useCallback, useMemo, useState } from 'react'
import type { DeploymentStep, DeploymentStepKind } from 'thefactory-tools/types'
import {
  addDeploymentNeed,
  addDeploymentStep,
  changeDeploymentStepKind,
  deploymentDraftProblems,
  deploymentProblemsByStep,
  deploymentStepEditorViews,
  moveDeploymentStep,
  removeDeploymentNeed,
  removeDeploymentStep,
  setDeploymentNeed,
  setDeploymentStepField,
  setDeploymentStepFlag,
  type DeploymentStepFlag,
} from '../utils/deployment'
import type { DeploymentStepEditorView, DeploymentStepFieldKey } from '../utils/deploymentTypes'

export type UseDeploymentRecipeDraft = {
  editing: boolean
  steps: DeploymentStepEditorView[]
  /** Problems of the whole recipe, not of one step. */
  recipeProblems: string[]
  saving: boolean
  begin: () => void
  cancel: () => void
  add: () => void
  remove: (index: number) => void
  move: (index: number, by: -1 | 1) => void
  setKind: (index: number, kind: DeploymentStepKind) => void
  setField: (index: number, key: DeploymentStepFieldKey | 'label', value: string) => void
  setFlag: (index: number, flag: DeploymentStepFlag, on: boolean) => void
  /** The projects a command step can need running: the other projects of its project's groups. */
  neededProjects: Array<{ id: string; title: string }>
  addNeed: (index: number) => void
  removeNeed: (index: number, need: number) => void
  setNeed: (index: number, need: number, field: 'projectId' | 'url', value: string) => void
  /** Save when nothing is wrong; the backend's problems show where they belong. */
  save: () => Promise<void>
}

/**
 * The recipe being edited: a copy of the saved steps changed field by field,
 * checked as typed the way the backend checks it, and the backend's own
 * problems shown on the step each names once a save is refused.
 */
export function useDeploymentRecipeDraft(input: {
  saved: DeploymentStep[]
  serverProblems: readonly string[]
  saving: boolean
  saveRecipe: (steps: DeploymentStep[]) => Promise<boolean>
  clearServerProblems: () => void
  neededProjects?: Array<{ id: string; title: string }>
}): UseDeploymentRecipeDraft {
  const { saved, serverProblems, saving, saveRecipe, clearServerProblems } = input
  const [draft, setDraft] = useState<DeploymentStep[] | undefined>(undefined)
  const [checked, setChecked] = useState(false)
  const edit = useCallback(
    (change: (steps: DeploymentStep[]) => DeploymentStep[]) =>
      setDraft((steps) => change(steps ?? [])),
    [],
  )
  const steps = draft ?? []
  const problems = useMemo(() => {
    const local = checked ? deploymentDraftProblems(steps) : []
    return deploymentProblemsByStep([...local, ...serverProblems])
  }, [checked, steps, serverProblems])
  const views = useMemo(() => deploymentStepEditorViews(steps, problems.steps), [steps, problems])
  const at = (index: number, change: (step: DeploymentStep) => DeploymentStep) =>
    edit((all) => all.map((step, i) => (i === index ? change(step) : step)))

  return {
    editing: draft !== undefined,
    steps: views,
    recipeProblems: problems.recipe,
    saving,
    begin: () => {
      clearServerProblems()
      setChecked(false)
      setDraft(saved.length > 0 ? saved : addDeploymentStep([]))
    },
    cancel: () => {
      clearServerProblems()
      setDraft(undefined)
    },
    add: () => edit(addDeploymentStep),
    remove: (index) => edit((all) => removeDeploymentStep(all, index)),
    move: (index, by) => edit((all) => moveDeploymentStep(all, index, by)),
    setKind: (index, kind) => at(index, (step) => changeDeploymentStepKind(step, kind)),
    setField: (index, key, value) => at(index, (step) => setDeploymentStepField(step, key, value)),
    setFlag: (index, flag, on) => at(index, (step) => setDeploymentStepFlag(step, flag, on)),
    neededProjects: input.neededProjects ?? [],
    addNeed: (index) => at(index, addDeploymentNeed),
    removeNeed: (index, need) => at(index, (step) => removeDeploymentNeed(step, need)),
    setNeed: (index, need, field, value) =>
      at(index, (step) => setDeploymentNeed(step, need, field, value)),
    save: async () => {
      setChecked(true)
      if (deploymentDraftProblems(steps).length > 0) return
      if (await saveRecipe(steps)) setDraft(undefined)
    },
  }
}
