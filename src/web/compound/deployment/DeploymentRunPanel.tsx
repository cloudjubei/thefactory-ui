import { useState } from 'react'
import {
  DEPLOYMENT_AT_COMMIT,
  DEPLOYMENT_CARRY_ON,
  DEPLOYMENT_COMMITS,
  DEPLOYMENT_PROGRESS,
  DEPLOYMENT_RETRY,
  DEPLOYMENT_SIGN_IN_HOLD_NOTE,
  DEPLOYMENT_STARTED_BY,
  DEPLOYMENT_STEP_CARRIED,
  DEPLOYMENT_STEP_CONFIRMED,
  DEPLOYMENT_STEP_NO_OUTPUT,
  DEPLOYMENT_STEP_NOT_STARTED,
  DEPLOYMENT_STEP_SKIPPED,
  DEPLOYMENT_STOP,
  DEPLOYMENT_STOP_DEPLOYMENT,
  DEPLOYMENT_STOPPED_NOTE,
  DEPLOYMENT_TAG_WORD,
  deploymentStepBody,
  deploymentStepIsLive,
  foldDeploymentSteps,
  needsProviderSignIn,
  useDeploymentOpenSteps,
  useProviderSignIn,
  type DeploymentRunActions,
  type DeploymentRunView,
  type DeploymentStepBodyKind,
  type DeploymentStepRowView,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import { TerminalOutput } from '../TerminalOutput'
import DeploymentFixerOutput from './DeploymentFixerOutput'
import DeploymentReleaseCard from './DeploymentReleaseCard'
import DeploymentSignInAsk from './DeploymentSignInAsk'
import DeploymentStepList from './DeploymentStepList'
import DeploymentVersionAsk from './DeploymentVersionAsk'

export type DeploymentRunPanelProps = {
  run: DeploymentRunView
  actions: DeploymentRunActions
  /** A heading of its own: the project's name on a group page. */
  heading?: string
  /** Folded to the step before the current one, it and the next: the group page. */
  folded?: boolean
}

const CALLOUT = 'flex flex-col gap-1.5 rounded-[10px] border p-3'
const NEEDS = `${CALLOUT} border-(--status-on_hold-soft-border) bg-(--status-on_hold-soft-bg)`
const BAD = `${CALLOUT} border-(--status-stuck-soft-border) bg-(--status-stuck-soft-bg)`
const QUIET = `${CALLOUT} border-(--border-default) bg-(--surface-base)`

const QUIET_WORDS: Partial<Record<DeploymentStepBodyKind, string>> = {
  queued: DEPLOYMENT_STEP_NOT_STARTED,
  skipped: DEPLOYMENT_STEP_SKIPPED,
  confirmed: DEPLOYMENT_STEP_CONFIRMED,
}

function Output({ text, live }: { text: string | undefined; live: boolean }) {
  if (text === undefined) return null
  return text ? (
    <TerminalOutput text={text} follow={live} />
  ) : (
    <div className="text-xs text-(--text-muted)">{DEPLOYMENT_STEP_NO_OUTPUT}</div>
  )
}

/**
 * One deployment as its steps: a header with its status, when it started and
 * Stop; each step open on a press with its output streaming in; the step that
 * waits on the person open with its confirmation — the exact commit shown —
 * and a failed step with Retry, and Carry on where it is optional, which asks
 * once more before it goes on. A deploy check that holds for a sign-in offers
 * it in place and carries on by itself; a run whose sign-in ends before its
 * deploy check asks above its steps. An agent fixing a step shows from the
 * moment it starts, a project started for a step shows starting, and a
 * failure outside the code reads as needing the person.
 */
export default function DeploymentRunPanel({
  run,
  actions,
  heading,
  folded = false,
}: DeploymentRunPanelProps) {
  const { open, toggle } = useDeploymentOpenSteps(run, actions.openStep)
  const [unfolded, setUnfolded] = useState(false)
  const acting = actions.acting(run.id)
  const wanted = run.failure?.signIn
  const signIn = useProviderSignIn(wanted?.provider ?? '')
  const asksSignIn = !!signIn.spec && signIn.available && needsProviderSignIn(signIn.view)

  const stopButton = (label: string) =>
    run.canStop ? (
      <Button variant="ghost" size="sm" onClick={() => actions.requestStop(run.id)}>
        {label}
      </Button>
    ) : null

  const body = (row: DeploymentStepRowView) => {
    const inner = openBody(row)
    if (!row.release && !row.approval) return inner
    return (
      <div className="flex flex-col gap-2">
        {row.approval ? (
          <div className={NEEDS}>
            <div className="text-[13px] font-semibold text-(--text-primary)">
              {row.approval.title}
            </div>
            <div className="text-xs text-(--text-secondary)">{row.approval.line}</div>
            <div>
              <a
                href={row.approval.url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex h-7 items-center rounded-md bg-(--accent-primary) px-3 text-xs font-medium text-(--text-on-accent) hover:opacity-90"
              >
                {row.approval.action} ↗
              </a>
            </div>
          </div>
        ) : null}
        {row.release ? <DeploymentReleaseCard release={row.release} /> : null}
        {inner}
      </div>
    )
  }

  const openBody = (row: DeploymentStepRowView) => {
    if (!open.has(row.id)) return null
    const log = row.attempt > 0 ? actions.logOf(run.id, row.id, row.attempt) : undefined
    const kind = deploymentStepBody(run, row)
    const live = deploymentStepIsLive(row)
    const confirm = run.confirm
    const failure = run.failure
    if (kind === 'confirm' && confirm) {
      return (
        <div className={NEEDS}>
          <div className="text-[13px] font-semibold text-(--text-primary)">{confirm.question}</div>
          <div className="text-xs text-(--text-secondary)">{confirm.note ?? confirm.what}</div>
          {confirm.bumps ? null : (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-(--text-secondary)">
              {confirm.publish ? (
                <>
                  <span>{DEPLOYMENT_TAG_WORD}</span>
                  <code className="font-mono text-[11.5px] text-(--text-primary)">
                    {confirm.publish.tag}
                  </code>
                  <span>·</span>
                </>
              ) : null}
              <span>{DEPLOYMENT_AT_COMMIT}</span>
              <code className="font-mono text-[11.5px] text-(--text-primary)" title={confirm.sha}>
                {confirm.shortSha}
              </code>
            </div>
          )}
          {confirm.publish ? (
            <details open>
              <summary className="cursor-pointer text-xs text-(--text-secondary)">
                {confirm.publish.filesSummary}
              </summary>
              <ul className="mt-1.5 flex flex-col gap-1 text-xs">
                {confirm.publish.files.map((f) => (
                  <li key={f.path} className="flex items-baseline gap-2">
                    <code className="font-mono text-[11px] text-(--text-primary)">{f.path}</code>
                    <span className="text-(--text-muted)">{f.size}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          {confirm.bumps ? (
            <ul className="mt-0.5 flex flex-col gap-1 text-xs">
              {confirm.bumps.map((b) => (
                <li key={b.projectId} className="flex flex-wrap items-baseline gap-2">
                  <span className="w-40 shrink-0 truncate font-medium text-(--text-primary)">
                    {b.title}
                  </span>
                  <code className="font-mono text-[11px] text-(--text-muted)">{b.from}</code>
                  <span className="text-(--text-muted)">→</span>
                  <code className="font-mono text-[11px] text-(--text-primary)">{b.to}</code>
                </li>
              ))}
            </ul>
          ) : confirm.commits.length > 0 ? (
            <details open>
              <summary className="cursor-pointer text-xs text-(--text-secondary)">
                {DEPLOYMENT_COMMITS(confirm.commits.length)}
              </summary>
              <ul className="mt-1.5 flex flex-col gap-1 text-xs">
                {confirm.commits.map((c) => (
                  <li key={c.sha} className="flex items-baseline gap-2">
                    <code className="font-mono text-[11px] text-(--text-muted)">{c.shortSha}</code>
                    <span className="text-(--text-primary)">{c.subject}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              disabled={acting}
              onClick={() => void actions.confirm(run.id, confirm.stepId)}
            >
              {confirm.button}
            </Button>
            {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
          </div>
        </div>
      )
    }
    if (kind === 'version' && run.versionAsk) {
      const ask = run.versionAsk
      return (
        <DeploymentVersionAsk
          ask={ask}
          className={NEEDS}
          acting={acting}
          onAnswer={(versions) => void actions.answerVersion(run.id, ask.stepId, versions)}
          {...(run.canStop ? { onStop: () => actions.requestStop(run.id) } : {})}
        />
      )
    }
    if (kind === 'carry-on-ask' && failure?.ask) {
      return (
        <div className="flex flex-col gap-2">
          <Output text={log} live={live} />
          <div className={BAD}>
            <div className="text-[13px] font-semibold text-(--text-primary)">
              {failure.ask.question}
            </div>
            <div className="text-xs text-(--text-secondary)">{failure.ask.error}</div>
            <div className="text-xs text-(--text-secondary)">{failure.ask.next}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Button
                variant="danger"
                size="sm"
                disabled={acting}
                onClick={() => void actions.carryOn(run.id, failure.stepId)}
              >
                {DEPLOYMENT_CARRY_ON}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={acting}
                onClick={() => void actions.retry(run.id, failure.stepId)}
              >
                {DEPLOYMENT_RETRY}
              </Button>
              {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
            </div>
          </div>
        </div>
      )
    }
    if (kind === 'sign-in' && row.heldForSignIn) {
      return (
        <DeploymentSignInAsk
          provider={row.heldForSignIn.provider}
          title={row.stateLabel}
          line={DEPLOYMENT_SIGN_IN_HOLD_NOTE}
          {...(row.heldForSignIn.region ? { region: row.heldForSignIn.region } : {})}
        />
      )
    }
    if (kind === 'fixing' && row.fixing) {
      return (
        <div className="flex flex-col gap-2">
          <Output text={log} live={live} />
          <DeploymentFixerOutput projectId={run.projectId} fixing={row.fixing} />
        </div>
      )
    }
    if (kind === 'starting' && row.starting) {
      return (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-medium text-(--text-secondary)">
            {row.starting.label}{' '}
            <span className="font-mono text-(--text-muted)">{row.starting.url}</span>
          </div>
          <Output text={log} live={live} />
        </div>
      )
    }
    if (kind === 'failure' && failure) {
      return (
        <div className="flex flex-col gap-2">
          <Output text={log} live={live} />
          <div className={failure.environment ? NEEDS : BAD}>
            <div className="text-[13px] font-semibold text-(--text-primary)">{failure.reason}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {asksSignIn && signIn.spec ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={signIn.starting}
                  onClick={() => signIn.signIn(wanted?.region)}
                >
                  {signIn.spec.action}
                </Button>
              ) : null}
              <Button
                variant={asksSignIn ? 'secondary' : 'primary'}
                size="sm"
                disabled={acting}
                onClick={() => void actions.retry(run.id, failure.stepId)}
              >
                {DEPLOYMENT_RETRY}
              </Button>
              {failure.canCarryOn ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={acting}
                  onClick={() => void actions.askCarryOn(run.id, failure.stepId)}
                >
                  {DEPLOYMENT_CARRY_ON}
                </Button>
              ) : null}
              {stopButton(DEPLOYMENT_STOP_DEPLOYMENT)}
            </div>
            {asksSignIn && signIn.error ? (
              <div className="text-xs text-(--status-stuck-soft-fg)">{signIn.error}</div>
            ) : null}
            <div className="text-[11px] text-(--text-muted)">{failure.hint}</div>
          </div>
        </div>
      )
    }
    if (kind === 'stopped') {
      return (
        <div className="flex flex-col gap-2">
          <Output text={log} live={live} />
          <div className={QUIET}>
            <div className="text-[13px] font-semibold text-(--text-primary)">{run.stoppedAt}</div>
            <div className="text-xs text-(--text-secondary)">{DEPLOYMENT_STOPPED_NOTE}</div>
          </div>
        </div>
      )
    }
    if (kind === 'output') return <Output text={log} live={live} />
    if (kind === 'carried') {
      return (
        <div className="flex flex-col gap-2">
          <div className="text-xs text-(--text-muted)">{DEPLOYMENT_STEP_CARRIED}</div>
          <Output text={log} live={live} />
        </div>
      )
    }
    return <div className="text-xs text-(--text-muted)">{QUIET_WORDS[kind]}</div>
  }

  const shown = foldDeploymentSteps(run.steps, run.currentStepId, !folded || unfolded)
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {heading ? (
            <h3 className="text-[13px] font-semibold text-(--text-primary)">{heading}</h3>
          ) : null}
          <ToneBadge tone={run.tone}>{run.statusLabel}</ToneBadge>
          <span className="text-xs text-(--text-muted)">
            {folded
              ? `${DEPLOYMENT_PROGRESS(run.doneCount, run.total)} · ${run.progress}`
              : DEPLOYMENT_STARTED_BY(run.started)}
          </span>
          {run.duration ? <DurationChip label={run.duration} /> : null}
        </div>
        {stopButton(DEPLOYMENT_STOP)}
      </div>
      {run.signIn ? (
        <DeploymentSignInAsk
          provider={run.signIn.provider}
          title={run.signIn.title}
          line={run.signIn.line}
          {...(run.signIn.region ? { region: run.signIn.region } : {})}
        />
      ) : null}
      <DeploymentStepList
        rows={shown.rows}
        earlier={shown.earlier}
        later={shown.later}
        onUnfold={() => setUnfolded(true)}
        onToggle={(row) => toggle(row.id)}
        isOpen={(row) => open.has(row.id)}
        renderBody={body}
        onReveal={(row, file) => void actions.revealOutput(run.id, row.id, file.path)}
        revealOf={(row, file) => actions.revealOf(run.id, row.id, file.path)}
      />
    </div>
  )
}
