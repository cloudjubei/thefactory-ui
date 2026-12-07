import type { FeatureRequestAcceptance, FeatureRequestResumeMode } from 'thefactory-tools/types'

/**
 * How a project takes the requests other projects send it, in the order the picker offers them.
 * Autonomous accepts each as it arrives and runs it with its plan approved by itself; the
 * sign-off stays the person's.
 */
export const CROSS_PROJECT_ACCEPTANCE_OPTIONS: readonly {
  value: FeatureRequestAcceptance
  label: string
  /** The one word it reads as beside another setting. */
  short: string
}[] = [
  { value: 'manual', label: 'Manual — hold for my approval', short: 'Manual' },
  { value: 'autonomous', label: 'Autonomous — start the work, I sign off', short: 'Autonomous' },
  { value: 'off', label: 'Off — decline inbound requests', short: 'Off' },
]

/** The ways a sender can continue when a request it sent ends, in the order the picker offers them. */
export const CROSS_PROJECT_RESUME_OPTIONS: readonly {
  value: FeatureRequestResumeMode
  label: string
  /** The one word it reads as beside another setting. */
  short: string
}[] = [
  { value: 'ask', label: 'Ask — before the agent carries on', short: 'Ask' },
  { value: 'notify', label: 'Notify — I reopen the chat', short: 'Notify' },
  { value: 'auto', label: 'Automatic — the agent carries on', short: 'Automatic' },
]

/** What the Cross-project settings say about a request a project sent. */
export const CROSS_PROJECT_RESUME_COPY = {
  label: 'When a request you sent finishes',
  override: (project: string) => `When a request ${project} sent finishes`,
  useDefault: (label: string) => `Use default (${label})`,
  effective: 'Effective for this project:',
} as const

/** The picker value that means this project follows the default. */
export const CROSS_PROJECT_USE_DEFAULT = '__default'
