import { useState, type ReactNode } from 'react'
import {
  DEPLOYMENT_ADD_STEP,
  DEPLOYMENT_BACK,
  DEPLOYMENT_CURRENT_HEADING,
  DEPLOYMENT_EDIT_RECIPE,
  DEPLOYMENT_EMPTY_RECIPE,
  DEPLOYMENT_HIDE_RECIPE,
  DEPLOYMENT_RECIPE_COUNT,
  DEPLOYMENT_RECIPE_HEADING,
  DEPLOYMENT_RECIPE_INTRO,
  DEPLOYMENT_SHOW_RECIPE,
  type DeploymentRecipeView,
  type LaunchModelChipSlot,
  type UseDeploymentRecipeDraft,
  type UseProjectDeployment,
} from '../../../headless'
import { IconChevronLeft } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import DeploymentPastList from './DeploymentPastList'
import DeploymentRecipeEditor from './DeploymentRecipeEditor'
import DeploymentReleasePick from './DeploymentReleasePick'
import DeploymentRestart from './DeploymentRestart'
import DeploymentRunPanel from './DeploymentRunPanel'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStepList from './DeploymentStepList'
import DeploymentStopDialog from './DeploymentStopDialog'

export type DeploymentProjectPageProps = {
  deployment: UseProjectDeployment
  draft: UseDeploymentRecipeDraft
  /** The app's model chip: the agent that fixes a failing step. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** A past deployment opened on its own. */
  runId?: string
  onOpenRun: (runId: string) => void
  onBack: () => void
}

function StartForm({
  recipe,
  deployment,
  renderModelChip,
}: {
  recipe: DeploymentRecipeView
  deployment: UseProjectDeployment
  renderModelChip?: DeploymentProjectPageProps['renderModelChip']
}) {
  const ask = deployment.page.recipeFolded ? undefined : deployment.page.signInAsk
  return (
    <div className="flex flex-col gap-3">
      {ask ? <DeploymentSignInAsk {...ask} onDismiss={deployment.dismissSignInAsk} /> : null}
      <DeploymentStepList
        rows={recipe.steps}
        renderControl={(row) =>
          row.optional ? (
            <Switch
              checked={row.state !== 'skipped'}
              onCheckedChange={() => deployment.toggleSkip(row.id)}
              ariaLabel={row.title}
            />
          ) : (
            <span />
          )
        }
        renderBody={(row) =>
          recipe.release && row.id === recipe.release.stepId ? (
            <DeploymentReleasePick release={recipe.release} onChange={deployment.setRelease} />
          ) : null
        }
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {renderModelChip ? renderModelChip(deployment.modelChip) : null}
        {recipe.blocked ? (
          <span className="text-xs text-(--text-muted)">{recipe.blocked}</span>
        ) : null}
        <Button variant="run" disabled={!recipe.canStart} onClick={() => void deployment.start()}>
          {recipe.startLabel}
        </Button>
      </div>
    </div>
  )
}

/**
 * A project's Deployment page, as design B lays it out: the newest run as a
 * step list with its decisions on the step they belong to, kept with how it
 * ended — one that stopped or failed offers Start again in place; the recipe
 * with its optional steps to turn off, the agent and Start, asking for a
 * sign-in first when the deploy check needs one; and the deployments before,
 * each opening on a press.
 */
export default function DeploymentProjectPage({
  deployment,
  draft,
  renderModelChip,
  runId,
  onOpenRun,
  onBack,
}: DeploymentProjectPageProps) {
  const [recipeShown, setRecipeShown] = useState(false)
  const { page } = deployment
  const opened = runId ? deployment.runView(runId) : undefined
  const stop = deployment.stopAsked
  const editButton = !draft.editing ? (
    <Button variant="ghost" size="sm" onClick={draft.begin}>
      {page.hasRecipe ? DEPLOYMENT_EDIT_RECIPE : DEPLOYMENT_ADD_STEP}
    </Button>
  ) : null

  const recipeBody = draft.editing ? (
    <DeploymentRecipeEditor draft={draft} />
  ) : page.hasRecipe ? (
    <StartForm recipe={page.recipe} deployment={deployment} renderModelChip={renderModelChip} />
  ) : (
    <div className="rounded-[10px] border border-dashed border-(--border-default) px-3 py-4 text-[13px] text-(--text-muted)">
      {DEPLOYMENT_EMPTY_RECIPE}
    </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      {deployment.error ? (
        <Alert variant="error" onDismiss={deployment.dismissError}>
          {deployment.error}
        </Alert>
      ) : null}
      {runId ? (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 self-start text-xs text-(--accent-soft-fg) hover:underline"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            {DEPLOYMENT_BACK}
          </button>
          {opened ? <DeploymentRunPanel run={opened} actions={deployment} /> : null}
        </div>
      ) : (
        <>
          {page.current ? (
            <section className="flex flex-col gap-2">
              <h2 className="text-[15px] font-semibold text-(--text-primary)">
                {DEPLOYMENT_CURRENT_HEADING}
              </h2>
              <DeploymentRunPanel run={page.current} actions={deployment} />
              {page.restart ? (
                <DeploymentRestart
                  restart={page.restart}
                  modelChip={deployment.modelChip}
                  {...(renderModelChip ? { renderModelChip } : {})}
                  onToggleSkip={(stepId) =>
                    deployment.toggleRestartSkip(page.restart!.projectId, stepId)
                  }
                  onStart={() => void deployment.restart(page.restart!.runId)}
                />
              ) : null}
              {page.signInAsk && page.recipeFolded ? (
                <DeploymentSignInAsk {...page.signInAsk} onDismiss={deployment.dismissSignInAsk} />
              ) : null}
            </section>
          ) : null}
          {page.recipeFolded ? (
            <section className="flex flex-col gap-3 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) p-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="flex flex-1 items-center justify-between gap-2 text-left"
                  onClick={() => setRecipeShown((shown) => !shown)}
                >
                  <h3 className="text-[13px] font-semibold text-(--text-primary)">
                    {DEPLOYMENT_RECIPE_COUNT(page.recipe.stepCount)}
                  </h3>
                  <span className="text-[11px] text-(--text-muted)">
                    {recipeShown || draft.editing ? DEPLOYMENT_HIDE_RECIPE : DEPLOYMENT_SHOW_RECIPE}
                  </span>
                </button>
                {recipeShown ? editButton : null}
              </div>
              {recipeShown || draft.editing ? recipeBody : null}
            </section>
          ) : (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-(--text-primary)">
                  {DEPLOYMENT_RECIPE_HEADING}
                </h2>
                {editButton}
              </div>
              <p className="text-xs text-(--text-muted)">{DEPLOYMENT_RECIPE_INTRO}</p>
              {recipeBody}
            </section>
          )}
          <DeploymentPastList rows={page.past} onOpen={onOpenRun} />
        </>
      )}
      <DeploymentStopDialog
        asked={stop ? { title: stop.title, step: stop.progress, runId: stop.id } : undefined}
        onKeepGoing={deployment.cancelStop}
        onStop={(id) => void deployment.confirmStop(id)}
      />
    </div>
  )
}
