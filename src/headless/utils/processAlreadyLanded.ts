import {
  PROCESS_ALREADY_LANDED_ACTION_COPY,
  PROCESS_ALREADY_LANDED_TEXT,
} from 'thefactory-tools/constants'
import type {
  ProcessIntegrationLandedBy,
  ProcessIntegrationMode,
  ProcessRun,
  ProcessWorkBranch,
} from 'thefactory-tools/types'
import {
  processAlreadyLandedSince,
  processAlreadyLandedText,
  processRunAlreadyLandedOffered,
  processRunParkAlreadyLandedOffered,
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
 * finishing does. `undefined` unless the server read the base as holding it. Pure.
 */
export function processAlreadyLandedOffer(
  run: Pick<ProcessRun, 'storyId' | 'scope' | 'projectId' | 'workBranch'>,
  preview: ProcessRunLandingPreview | undefined,
): ProcessAlreadyLandedOffer | undefined {
  const branch = run.workBranch
  if (!preview?.offered || preview.check.kind !== 'already-landed' || !branch) return undefined
  const { landedBy } = preview.check
  return {
    text: processAlreadyLandedText(branch.baseRef, landedBy),
    sha: landedBy.commit,
    features: preview.features.map((f) => ({
      dependency: runStoryRef(run, f.id) ?? f.id,
      title: f.title,
      becomesDone: f.after === 'done' && f.status !== 'done',
    })),
    label: PROCESS_ALREADY_LANDED_ACTION_COPY.label,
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
 * nothing to bring in, so it says so, the decision reads Accept report and no
 * way of merging is asked for. `undefined` while the run has something to merge. Pure.
 */
export function processNothingToMergeSignOff(
  workBranch: Pick<ProcessWorkBranch, 'name' | 'baseRef' | 'shadow'>,
  nothingToMerge: boolean | undefined,
  modes?: readonly ProcessIntegrationMode[],
): ProcessNothingToMergeSignOff | undefined {
  if (!nothingToMerge) return undefined
  return {
    notice: PROCESS_ACCEPT_REPORT_COPY.notice,
    approveLabel: PROCESS_ACCEPT_REPORT_COPY.approve,
    approveDoes: PROCESS_ACCEPT_REPORT_COPY.does,
    decision: { mode: processIntegrationChoices(workBranch, modes)[0]?.mode ?? 'merge' },
  }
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
