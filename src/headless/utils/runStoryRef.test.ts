import { describe, expect, it } from 'vitest'

import { foreignDependency, withoutOwnProject } from './storyDependency'
import { runStoryRef, storyRefIn } from './runStoryRef'

const STORY = '11111111-1111-4111-8111-111111111111'
const FEATURE = '22222222-2222-4222-8222-222222222222'

describe('storyRefIn', () => {
  it('qualifies a story and a feature with the project they live in', () => {
    expect(storyRefIn('web', STORY)).toBe(`web/${STORY}`)
    expect(storyRefIn('web', STORY, FEATURE)).toBe(`web/${STORY}.${FEATURE}`)
  })

  it("leaves them bare when no project is known or the home is a group's store", () => {
    expect(storyRefIn(undefined, STORY)).toBe(STORY)
    expect(storyRefIn(undefined, STORY, FEATURE)).toBe(`${STORY}.${FEATURE}`)
    expect(storyRefIn('@group-g1', STORY, FEATURE)).toBe(`${STORY}.${FEATURE}`)
  })

  it('reads as foreign from another project and as own from its project', () => {
    const ref = storyRefIn('web', STORY, FEATURE)
    expect(foreignDependency(ref, 'api')).toEqual({
      projectId: 'web',
      storyId: STORY,
      featureId: FEATURE,
    })
    expect(foreignDependency(ref, 'web')).toBeUndefined()
    expect(withoutOwnProject(ref, 'web')).toBe(`${STORY}.${FEATURE}`)
  })
})

describe('runStoryRef', () => {
  it("names a project run's story, or one of its features, in the run's project", () => {
    const run = { storyId: STORY, scope: { kind: 'project' as const, projectId: 'web' } }
    expect(runStoryRef(run)).toBe(`web/${STORY}`)
    expect(runStoryRef(run, FEATURE)).toBe(`web/${STORY}.${FEATURE}`)
  })

  it("names a group leg's story in the leg's checkout project, not the group", () => {
    const leg = {
      storyId: STORY,
      projectId: 'docs',
      scope: { kind: 'group' as const, groupId: 'g1' },
    }
    expect(runStoryRef(leg, FEATURE)).toBe(`docs/${STORY}.${FEATURE}`)
  })

  it('leaves a checkout-less group run bare and gives nothing without a story', () => {
    expect(runStoryRef({ storyId: STORY, scope: { kind: 'group', groupId: 'g1' } })).toBe(STORY)
    expect(runStoryRef({ scope: { kind: 'project', projectId: 'web' } }, FEATURE)).toBeUndefined()
  })
})
