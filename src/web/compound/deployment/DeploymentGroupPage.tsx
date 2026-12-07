import { useState, type ReactNode } from 'react'
import {
  DEPLOYMENT_BACK,
  DEPLOYMENT_EARLIER_RUNS,
  DEPLOYMENT_HIDE_EARLIER_RUNS,
  DEPLOYMENT_GROUP_INTRO,
  DEPLOYMENT_GROUP_START_HEADING,
  DEPLOYMENT_NEEDS_YOU,
  DEPLOYMENT_NOT_STARTED,
  type DeploymentGroupStackView,
  type LaunchModelChipSlot,
  type UseGroupDeployment,
} from '../../../headless'
import { IconChevronLeft } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import { Switch } from '../../primitives/Switch'
import ToneBadge from '../chips/ToneBadge'
import DeploymentPastList from './DeploymentPastList'
import DeploymentRestart from './DeploymentRestart'
import DeploymentRunPanel from './DeploymentRunPanel'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStopDialog from './DeploymentStopDialog'

export type DeploymentGroupPageProps = {
  deployment: UseGroupDeployment
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
  /** A past group deployment opened on its own. */
  groupRunId?: string
  onOpenGroupRun: (groupRunId: string) => void
  onBack: () => void
}

function Stack({
  stack,
  deployment,
  folded,
  renderModelChip,
}: {
  stack: DeploymentGroupStackView
  deployment: UseGroupDeployment
  folded: boolean
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}) {
  const [earlierShown, setEarlierShown] = useState(false)
  const { restart } = stack
  return (
    <div className="flex flex-col gap-2.5 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) p-3">
      <DeploymentRunPanel
        run={stack.run}
        actions={deployment}
        heading={stack.title}
        folded={folded}
      />
      {restart ? (
        <DeploymentRestart
          restart={restart}
          modelChip={deployment.modelChip}
          {...(renderModelChip ? { renderModelChip } : {})}
          onToggleSkip={(stepId) => deployment.toggleRestartSkip(restart.projectId, stepId)}
          onStart={() => void deployment.restart(restart.runId)}
        />
      ) : null}
      {stack.earlier.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setEarlierShown((shown) => !shown)}
            className="self-start text-xs text-(--accent-soft-fg) hover:underline"
          >
            {earlierShown
              ? DEPLOYMENT_HIDE_EARLIER_RUNS
              : DEPLOYMENT_EARLIER_RUNS(stack.earlier.length)}
          </button>
          {earlierShown
            ? stack.earlier.map((run) => (
                <div
                  key={run.id}
                  className="rounded-[10px] border border-(--border-subtle) bg-(--surface-base) p-3"
                >
                  <DeploymentRunPanel run={run} actions={deployment} folded />
                </div>
              ))
            : null}
        </div>
      ) : null}
    </div>
  )
}

function Stacks({
  stacks,
  deployment,
  folded,
  renderModelChip,
}: {
  stacks: DeploymentGroupStackView[]
  deployment: UseGroupDeployment
  folded: boolean
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {stacks.map((stack) => (
        <Stack
          key={`${stack.groupRunId ?? ''}:${stack.projectId}:${stack.run.id}`}
          stack={stack}
          deployment={deployment}
          folded={folded}
          {...(renderModelChip ? { renderModelChip } : {})}
        />
      ))}
    </div>
  )
}

/**
 * A group's Deployment page: what waits on the person on top, then every
 * project of each group deployment going on, stacked with its real status —
 * folded around where it is, each with its own confirmations and Stop; one
 * that stopped or failed offers Start again in its place, the runs it took
 * the place of a press away — the projects that could not start and why, the
 * start of the projects outside them, and the group deployments before.
 */
export default function DeploymentGroupPage({
  deployment,
  renderModelChip,
  groupRunId,
  onOpenGroupRun,
  onBack,
}: DeploymentGroupPageProps) {
  const { page } = deployment
  const stop = deployment.stopAsked
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      {deployment.error ? (
        <Alert variant="error" onDismiss={deployment.dismissError}>
          {deployment.error}
        </Alert>
      ) : null}
      {groupRunId ? (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 self-start text-xs text-(--accent-soft-fg) hover:underline"
          >
            <IconChevronLeft className="h-3.5 w-3.5" />
            {DEPLOYMENT_BACK}
          </button>
          <Stacks
            stacks={deployment.groupRunStacks(groupRunId)}
            deployment={deployment}
            folded={false}
          />
        </div>
      ) : (
        <>
          {page.needsYou.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <ToneBadge tone="on_hold">{DEPLOYMENT_NEEDS_YOU(page.needsYou.length)}</ToneBadge>
              <span className="text-(--text-muted)">
                {page.needsYou.map((n) => `${n.title}: ${n.step}`).join(' · ')}
              </span>
            </div>
          ) : null}
          {page.signInAsk ? (
            <DeploymentSignInAsk {...page.signInAsk} onDismiss={deployment.dismissSignInAsk} />
          ) : null}
          {page.stacks.length > 0 ? (
            <Stacks
              stacks={page.stacks}
              deployment={deployment}
              folded
              {...(renderModelChip ? { renderModelChip } : {})}
            />
          ) : null}
          {page.notStarted.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              {page.notStarted.map((n) => (
                <div
                  key={n.projectId}
                  className="flex flex-wrap items-center gap-2 rounded-[10px] border border-(--border-subtle) bg-(--surface-raised) px-3 py-2.5"
                >
                  <span className="text-[13px] font-semibold text-(--text-primary)">{n.title}</span>
                  <ToneBadge tone="empty">{DEPLOYMENT_NOT_STARTED}</ToneBadge>
                  <span className="text-xs text-(--text-muted)">{n.reason}</span>
                </div>
              ))}
            </div>
          ) : null}
          {page.showStart ? (
            <section className="flex flex-col gap-2">
              <h2 className="text-[15px] font-semibold text-(--text-primary)">
                {DEPLOYMENT_GROUP_START_HEADING}
              </h2>
              <div className="overflow-hidden rounded-[10px] border border-(--border-subtle) bg-(--surface-raised)">
                {page.picks.map((pick) => (
                  <div
                    key={pick.projectId}
                    className="flex items-start gap-2.5 border-t border-(--border-subtle) px-3.5 py-3 first:border-t-0"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4"
                      aria-label={pick.title}
                      checked={pick.picked}
                      disabled={pick.blocked !== undefined}
                      onChange={() => deployment.togglePick(pick.projectId)}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-(--text-primary)">
                          {pick.title}
                        </span>
                        <span className="text-[11px] text-(--text-muted)">
                          {pick.blocked ?? `${pick.runCount} steps`}
                        </span>
                      </div>
                      {pick.picked && pick.optionalSteps.length > 0 ? (
                        <div className="flex flex-wrap gap-4">
                          {pick.optionalSteps.map((step) => (
                            <Switch
                              key={step.id}
                              checked={step.state !== 'skipped'}
                              onCheckedChange={() =>
                                deployment.togglePickSkip(pick.projectId, step.id)
                              }
                              label={step.title}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-(--text-muted)">{DEPLOYMENT_GROUP_INTRO}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {renderModelChip ? renderModelChip(deployment.modelChip) : null}
                  <Button
                    variant="run"
                    disabled={!page.canStart}
                    onClick={() => void deployment.start()}
                  >
                    {page.startLabel}
                  </Button>
                </div>
              </div>
            </section>
          ) : null}
          <DeploymentPastList rows={page.past} onOpen={onOpenGroupRun} />
        </>
      )}
      <DeploymentStopDialog
        asked={
          stop ? { title: stop.title, step: stop.run.progress, runId: stop.run.id } : undefined
        }
        onKeepGoing={deployment.cancelStop}
        onStop={(id) => void deployment.confirmStop(id)}
      />
    </div>
  )
}
