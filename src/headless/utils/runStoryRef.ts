import type { ProcessRun } from 'thefactory-tools/types'

import { evidenceHomeOf, groupOfEvidenceHome } from './evidenceHome'

/**
 * A story, or one of its features, written with the project it lives in
 * (`projectId/storyId[.featureId]`), so it resolves whichever project is in
 * view — a group's run page shows its legs while another member is active.
 * Bare when the home is unknown or a group's store, which no reference can
 * name. Pure.
 */
export function storyRefIn(home: string | undefined, storyId: string, featureId?: string): string {
  const ref = featureId ? `${storyId}.${featureId}` : storyId
  return home && groupOfEvidenceHome(home) === undefined ? `${home}/${ref}` : ref
}

/** A run's story, or one of its features, in the run's own project; `undefined` for a run on no story. Pure. */
export function runStoryRef(
  run: Pick<ProcessRun, 'storyId' | 'scope' | 'projectId'>,
  featureId?: string,
): string | undefined {
  return run.storyId ? storyRefIn(evidenceHomeOf(run), run.storyId, featureId) : undefined
}
