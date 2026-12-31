import type { ProcessRun } from 'thefactory-tools/types'

import { RUN_NEEDS_YOU_NOTIFICATION_TAG } from './chatNotifyConstants'
import { isProcessRunCurrent } from './processRunCurrent'
import { RUN_STOPPED_REASONS, TEMPLATE_RUN_NOTICES } from './templateRunNoticeConstants'
import type {
  FinishedRunCheck,
  TemplateRunMoment,
  TemplateRunNotification,
} from './templateRunNoticeTypes'

/** Whether a run that came to need the person stopped on something gone wrong, or asks them. Pure. */
export function runStopMoment(run: Pick<ProcessRun, 'status' | 'park'>): TemplateRunMoment {
  if (run.status === 'failed') return 'stopped'
  if (run.status !== 'parked' || !run.park) return 'needs-you'
  return RUN_STOPPED_REASONS.has(run.park.reason) ? 'stopped' : 'needs-you'
}

/**
 * A run's notice for a project shown in the Template view: plain words about
 * the project, opening its App. One per run, replacing its last. Pure.
 */
export function templateRunNotification(
  runId: string,
  moment: TemplateRunMoment,
  project: { id: string; title: string },
): TemplateRunNotification {
  const { title, body } = TEMPLATE_RUN_NOTICES[moment]
  return {
    title,
    body: body(project.title),
    tag: `${RUN_NEEDS_YOU_NOTIFICATION_TAG}:${runId}`,
    open: { projectId: project.id, tab: 'app' },
  }
}

/**
 * The top-level runs that finished well since the marks were taken, with
 * nothing of them left to decide. With no marks yet none is told. Pure.
 */
export function finishedRunsSince<T extends ProcessRun>(
  runs: readonly T[],
  marks: ReadonlySet<string> | undefined,
): FinishedRunCheck<T> {
  const finished = runs.filter(
    (run) => !run.parentRunId && run.status === 'succeeded' && !isProcessRunCurrent(run),
  )
  return {
    arrived: marks ? finished.filter((run) => !marks.has(run.id)) : [],
    marks: new Set(finished.map((run) => run.id)),
  }
}
