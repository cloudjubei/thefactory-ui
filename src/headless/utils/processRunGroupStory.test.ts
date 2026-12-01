import { describe, expect, it } from 'vitest'
import type { ProcessRun } from 'thefactory-tools/types'

import { processRunGroupStoryStep } from './processRunGroupStory'
import { PROCESS_RUN_GROUP_STORY_COPY } from './processRunGroupStoryConstants'

const legs = { id: 'legs', name: 'Build in each project', kind: 'process', processId: 'story' }
const stopped = {
  scope: { kind: 'group', groupId: 'g' },
  status: 'parked',
  park: { reason: 'step-errored', stepId: 'legs', parkedAt: 1 },
  plan: { steps: [legs] },
} as unknown as ProcessRun

describe('processRunGroupStoryStep', () => {
  it('is the legs step a group’s run stopped on for want of a group story', () => {
    expect(processRunGroupStoryStep(stopped)).toMatchObject({ id: 'legs' })
  })

  it('is nothing for a run with one, one going, or none read', () => {
    expect(processRunGroupStoryStep({ ...stopped, groupStoryId: 'gs' })).toBeUndefined()
    expect(processRunGroupStoryStep({ ...stopped, status: 'running' })).toBeUndefined()
    expect(processRunGroupStoryStep(undefined)).toBeUndefined()
  })
})

describe('PROCESS_RUN_GROUP_STORY_COPY', () => {
  it('names the step and the group story attached', () => {
    expect(PROCESS_RUN_GROUP_STORY_COPY.body('Build')).toBe(
      '“Build” runs one leg per part of a group story. Pick one.',
    )
    expect(PROCESS_RUN_GROUP_STORY_COPY.attached('ZNR-1')).toBe(
      'Attached “ZNR-1” · starting the legs',
    )
  })
})
