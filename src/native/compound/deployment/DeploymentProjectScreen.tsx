import type { ReactNode } from 'react'
import {
  useDeploymentRecipeDraft,
  useProjectDeployment,
  type LaunchModelChipSlot,
} from '../../../headless'
import DeploymentProjectPage from './DeploymentProjectPage'

export type DeploymentProjectScreenProps = {
  projectId: string
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  runId?: string
  onOpenRun: (runId: string) => void
}

/** Native peer of web's `DeploymentProjectScreen`: the page, read and kept live. */
export default function DeploymentProjectScreen({
  projectId,
  ...page
}: DeploymentProjectScreenProps) {
  const deployment = useProjectDeployment(projectId)
  const draft = useDeploymentRecipeDraft({
    saved: deployment.steps,
    serverProblems: deployment.recipeProblems,
    saving: deployment.savingRecipe,
    saveRecipe: deployment.saveRecipe,
    clearServerProblems: deployment.clearRecipeProblems,
    neededProjects: deployment.neededProjects,
  })
  return <DeploymentProjectPage deployment={deployment} draft={draft} {...page} />
}
