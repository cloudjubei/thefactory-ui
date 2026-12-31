import type { ProcessParkReason } from 'thefactory-tools/types'
import type { TemplateRunMoment } from './templateRunNoticeTypes'

/** A run's notice in the Template view: about the project, never a run. */
export const TEMPLATE_RUN_NOTICES: Record<
  TemplateRunMoment,
  { title: string; body: (project: string) => string }
> = {
  'needs-you': {
    title: 'Needs you',
    body: (project) => `${project} needs an answer. Opens the app.`,
  },
  stopped: { title: 'It stopped', body: (project) => `Work on ${project} stopped. Opens the app.` },
  finished: { title: 'Finished', body: (project) => `${project} is ready. Opens the app.` },
}

/** The stops that are something gone wrong or run out, rather than a question for the person. */
export const RUN_STOPPED_REASONS: ReadonlySet<ProcessParkReason> = new Set([
  'step-failed',
  'budget-spent',
  'time-spent',
  'step-unchecked',
  'step-errored',
  'turn-limit',
  'spend-limit',
  'loop-exhausted',
  'no-steps',
  'unknown-step',
  'integration-failed',
])
