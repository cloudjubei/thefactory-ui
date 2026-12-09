import {
  PROCESS_ALREADY_LANDED_ACTION_COPY,
  PROCESS_COMMITTED_NOTHING_SETTLE_COPY,
  PROCESS_ALREADY_LANDED_TEXT,
  PROCESS_REPO_UNCHANGED_TEXT,
} from 'thefactory-tools/constants'
import type {
  ProcessIntegrationLandedBy,
  ProcessIntegrationMode,
  ProcessIntegrationOptions,
  ProcessRun,
  ProcessWorkBranch,
} from 'thefactory-tools/types'
import {
  processAlreadyLandedSince,
  processAlreadyLandedText,
  processRunAlreadyLandedOffered,
  processRunCommittedNothingApprovable,
  processRunNamedLandingOffered,
  processRunParkAlreadyLandedOffered,
  processSignOffGateId,
} from 'thefactory-tools/utils'

import { processIntegrationChoices } from './processIntegration'
import {
  PROCESS_ACCEPT_REPORT_COPY,
  PROCESS_ALREADY_LANDED_OFFER_DETAIL,
  PROCESS_NAMED_LANDING_COPY,
} from './processAlreadyLandedConstants'
import type {
  ProcessAlreadyLandedOffer,
  ProcessAlreadyOnBaseSignOff,
  ProcessNamedLanding,
  ProcessNothingToMergeSignOff,
  ProcessRunLandingPreview,
} from './processAlreadyLandedTypes'
import { runStoryRef } from './runStoryRef'

/**
 * Whether a run's page asks the server whether its base already holds its
 * work: once it ended approved and unmerged, or — `at: 'stop'` — while it waits
 * at a stop of its own. Pure.
 */
export function processAlreadyLandedAsked(
  run: ProcessRun | undefined,
  at: 'ended' | 'stop',
): boolean {
  if (!run) return false
  return at === 'stop'
    ? processRunParkAlreadyLandedOffered(run)
    : processRunAlreadyLandedOffered(run)
}

/**
 * "Finish as already landed" on an approved run whose work did not land: what
 * git found — where the base has held the work since — the features of its
 * story the run worked and whether finishing makes each done, and what
 * finishing does. A branch that committed nothing says nothing changed in the
 * repo and names no commit: the base tip it was cut from holds no work of it.
 * `undefined` unless the server read the base as holding it. Pure.
 */
export function processAlreadyLandedOffer(
  run: Pick<ProcessRun, 'storyId' | 'scope' | 'projectId' | 'workBranch'>,
  preview: ProcessRunLandingPreview | undefined,
): ProcessAlreadyLandedOffer | undefined {
  const branch = run.workBranch
  if (!preview?.offered || preview.check.kind !== 'already-landed' || !branch) return undefined
  const { landedBy, committedNothing } = preview.check
  return {
    ...(committedNothing
      ? { text: PROCESS_REPO_UNCHANGED_TEXT.done }
      : { text: processAlreadyLandedText(branch.baseRef, landedBy), sha: landedBy.commit }),
    features: preview.features.map((f) => ({
      dependency: runStoryRef(run, f.id) ?? f.id,
      title: f.title,
      becomesDone: f.after === 'done' && f.status !== 'done',
    })),
    label: committedNothing
      ? PROCESS_COMMITTED_NOTHING_SETTLE_COPY.label
      : PROCESS_ALREADY_LANDED_ACTION_COPY.label,
    detail: PROCESS_ALREADY_LANDED_OFFER_DETAIL(branch.name),
  }
}

/**
 * A sign-off whose work branch adds nothing its base does not already hold:
 * what the decision card says up front, the Approve button's words, and the
 * decision it sends — the first way offered, since nothing is merged and so
 * nothing more is asked. `undefined` when the base does not hold the work. Pure.
 */
export function processAlreadyOnBaseSignOff(
  workBranch: Pick<ProcessWorkBranch, 'name' | 'baseRef' | 'shadow'>,
  alreadyOnBase: Pick<ProcessIntegrationLandedBy, 'commit' | 'subject'> | undefined,
  modes?: readonly ProcessIntegrationMode[],
): ProcessAlreadyOnBaseSignOff | undefined {
  if (!alreadyOnBase) return undefined
  const mode = processIntegrationChoices(workBranch, modes)[0]?.mode ?? 'merge'
  return {
    notice: PROCESS_ALREADY_LANDED_TEXT.signOff(
      workBranch.baseRef,
      processAlreadyLandedSince(alreadyOnBase),
    ),
    approveLabel: PROCESS_ALREADY_LANDED_TEXT.approve(workBranch.baseRef),
    decision: { mode },
  }
}

/**
 * A sign-off whose work branch changed nothing: there is a report to accept and
 * nothing to bring in, so it says nothing changed in the repo and the decision
 * reads Accept report. Approving sends no way of bringing the work in where
 * the approval may stand without one (`wayless`, {@link processSignOffWayless}),
 * else the first way offered — nothing is merged either way, so nothing more is
 * asked. `undefined` while the run has something to merge. Pure.
 */
export function processNothingToMergeSignOff(
  workBranch: Pick<ProcessWorkBranch, 'name' | 'baseRef' | 'shadow'>,
  nothingToMerge: boolean | undefined,
  modes?: readonly ProcessIntegrationMode[],
  wayless = false,
): ProcessNothingToMergeSignOff | undefined {
  if (!nothingToMerge) return undefined
  return {
    notice: PROCESS_ACCEPT_REPORT_COPY.notice,
    approveLabel: PROCESS_ACCEPT_REPORT_COPY.approve,
    approveDoes: PROCESS_ACCEPT_REPORT_COPY.does,
    ...(wayless
      ? {}
      : { decision: { mode: processIntegrationChoices(workBranch, modes)[0]?.mode ?? 'merge' } }),
  }
}

/**
 * Whether approving the gate a run is stopped at may choose no way of bringing
 * its work in when its branch committed nothing: the run is no group's leg and
 * only a cleanup follows that gate, as the driver takes such an approval. Pure.
 */
export function processSignOffWayless(
  run: Pick<ProcessRun, 'park' | 'groupRunId' | 'plan'>,
): boolean {
  const stepId = run.park?.stepId
  return !!stepId && processRunCommittedNothingApprovable(run, stepId)
}

/**
 * The words a run's report sign-off approves with: a settled sign-off's own;
 * bringing the work in where the approval does; closing the run with its
 * report where it brings nothing in and ends the run; else plain Approve, the
 * choice keeping its own detail. Pure.
 */
export function processReportApproveWords(
  run: Pick<ProcessRun, 'park' | 'plan'>,
  integrating: boolean,
  settled?: { approveLabel: string; approveDoes?: string },
): { label: string; detail?: string } {
  if (settled) {
    return {
      label: settled.approveLabel,
      detail: settled.approveDoes ?? PROCESS_ACCEPT_REPORT_COPY.approveRunDoes,
    }
  }
  if (integrating) {
    return {
      label: PROCESS_ACCEPT_REPORT_COPY.approveRun,
      detail: PROCESS_ACCEPT_REPORT_COPY.approveRunDoes,
    }
  }
  const stepId = run.park?.stepId
  return stepId && processRunCommittedNothingApprovable({ plan: run.plan }, stepId)
    ? { label: PROCESS_ACCEPT_REPORT_COPY.approve, detail: PROCESS_ACCEPT_REPORT_COPY.does }
    : { label: PROCESS_ACCEPT_REPORT_COPY.approveRun }
}

/**
 * Whether "Merged another way?" first asks what the sign-off offers: at a
 * run's own sign-off, on a git branch, where its branch may have committed
 * nothing. Pure.
 */
export function processNamedLandingAsks(
  run: Pick<ProcessRun, 'status' | 'park' | 'plan' | 'workBranch'>,
): boolean {
  return (
    !!run.workBranch &&
    !run.workBranch.shadow &&
    run.status === 'parked' &&
    run.park?.reason === 'gate' &&
    run.park.childRunId === undefined &&
    run.park.stepId === processSignOffGateId(run.plan)
  )
}

/**
 * Whether "Merged another way?" is offered on a run's page: where the run
 * takes it, and — where it asks the sign-off first ({@link processNamedLandingAsks})
 * — once that is read and the branch committed something: work that committed
 * nothing has nothing to name as having merged it. Pure.
 */
export function processNamedLandingShown(
  run: Parameters<typeof processRunNamedLandingOffered>[0],
  options: Pick<ProcessIntegrationOptions, 'nothingToMerge'> | undefined,
): boolean {
  if (!processRunNamedLandingOffered(run)) return false
  if (!processNamedLandingAsks(run)) return true
  return options !== undefined && !options.nothingToMerge
}

/**
 * What a person typed to finish a run as merged by: a web link is the pull
 * request that brought the work in, any other single word the commit on the
 * base. Nothing for an empty field; more than one thing is refused. Pure.
 */
export function processNamedLandingInput(
  text: string,
): ProcessNamedLanding | { error: string } | undefined {
  const said = text.trim()
  if (!said) return undefined
  if (/\s/.test(said)) return { error: PROCESS_NAMED_LANDING_COPY.notOne }
  return /^https?:\/\//i.test(said) ? { pullRequestUrl: said } : { commit: said }
}

/** What finishing a run as merged by a link or a commit records, as its confirm says it. Pure. */
export function processNamedLandingConfirm(named: ProcessNamedLanding): string {
  return 'pullRequestUrl' in named
    ? PROCESS_NAMED_LANDING_COPY.confirmByLink(named.pullRequestUrl)
    : PROCESS_NAMED_LANDING_COPY.confirmByCommit(
        /^[0-9a-f]{9,40}$/i.test(named.commit) ? named.commit.slice(0, 8) : named.commit,
      )
}
