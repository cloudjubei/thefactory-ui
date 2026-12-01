import type { ProcessRun } from 'thefactory-tools/types'
import { processRunAwaitsGroupStory } from 'thefactory-tools/utils'

/**
 * The step a group's run stopped on for want of a group story — what its page
 * offers to attach one for — or `undefined` when it waits on no such thing. Pure.
 */
export function processRunGroupStoryStep(
  run: Parameters<typeof processRunAwaitsGroupStory>[0] | undefined,
): ProcessRun['plan']['steps'][number] | undefined {
  if (!run || !processRunAwaitsGroupStory(run)) return undefined
  return run.plan.steps.find((s) => s.id === run.park?.stepId)
}
