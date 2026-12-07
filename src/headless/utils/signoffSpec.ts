import type { AcceptanceOutsideLine, ProcessRunFeatureSplit } from 'thefactory-tools/types'

import { acceptanceCriteriaLines } from './signoffPage'
import { SIGNOFF_SPEC_MOVED } from './signoffSpecConstants'
import type { SignoffSpecCriteriaGroup } from './signoffSpecTypes'

/**
 * Every feature's acceptance criteria, grouped under the feature's chip in the
 * story's order — what the story spec card's checklist chip opens — each with
 * what its run moved out of it into which follow-up (`splits`, the run's
 * `featureSplits`). A feature that lists none and had nothing moved is left
 * out. Points another project owns (`acceptanceOutside`) ride along to be
 * warned of. `storyRef` is the story as a reference — qualified with its project
 * when it is not the one in view — and each chip extends it. Pure.
 */
export function signoffSpecCriteria(
  storyRef: string,
  features: readonly {
    id: string
    title: string
    acceptance: string | undefined
    acceptanceOutside?: readonly AcceptanceOutsideLine[]
  }[],
  splits: readonly ProcessRunFeatureSplit[] = [],
): SignoffSpecCriteriaGroup[] {
  return features.flatMap((f) => {
    const criteria = acceptanceCriteriaLines(f.acceptance)
    const moved = splits
      .filter((s) => s.featureId === f.id)
      .map((s) => SIGNOFF_SPEC_MOVED(s.followUp.title, s.moved))
    if (criteria.length === 0 && moved.length === 0) return []
    return [
      {
        key: f.id,
        dependency: `${storyRef}.${f.id}`,
        title: f.title,
        criteria,
        ...(moved.length > 0 ? { moved } : {}),
        ...(f.acceptanceOutside?.length ? { outside: [...f.acceptanceOutside] } : {}),
      },
    ]
  })
}
