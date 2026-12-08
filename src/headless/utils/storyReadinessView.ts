import type { Story } from 'thefactory-tools/types'
import { storyReadiness } from 'thefactory-tools/utils'

import { STORY_READINESS_COPY } from './storyReadinessViewConstants'
import type { StoryReadinessView } from './storyReadinessViewTypes'

const UNRUN_STATUSES: readonly Story['status'][] = ['done', 'deferred']

/**
 * A story's readiness badge, from the same check the planner and the queue
 * read; not shown on a story that is done or deferred. Pure.
 */
export function storyReadinessView(
  story: Pick<Story, 'status' | 'description' | 'plan' | 'blockers' | 'features'>,
): StoryReadinessView {
  const { ready, problems } = storyReadiness(story)
  return {
    shown: !UNRUN_STATUSES.includes(story.status),
    ready,
    label: ready ? STORY_READINESS_COPY.ready : STORY_READINESS_COPY.notReady(problems.length),
    hint: ready ? STORY_READINESS_COPY.readyHint : STORY_READINESS_COPY.notReadyHint,
    tone: ready ? 'done' : 'on_hold',
    problems: problems.map((problem, index) => ({
      ...problem,
      key: `${problem.featureId ?? 'story'}:${problem.kind}:${index}`,
    })),
  }
}
