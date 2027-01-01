import { describe, expect, it } from 'vitest'

import {
  processHandFinishConfirm,
  processHandFinishFollowTip,
  processHandFinishPick,
  processHandFinishPickValue,
  processHandFinishStart,
  processHandFinishView,
} from './processHandFinishView'
import { PROCESS_HAND_FINISH_COPY } from './processHandFinishViewConstants'

const plan = {
  steps: [
    { id: 'task', name: 'Last fixes', kind: 'agent' },
    { id: 'walkthrough', name: 'Walkthrough', kind: 'agent' },
    { id: 'code-review', name: 'Code review', kind: 'judge' },
    { id: 'sign-off', name: 'Sign-off', kind: 'gate', gateKind: 'sign-off' },
  ],
}

const run = (targets: string[]) =>
  ({
    status: 'parked',
    park: { reason: 'step-failed', stepId: 'task', parkedAt: 1 },
    plan,
    workBranchTip: 'abc1234',
    handFinishTargets: targets.map((stepId) => ({
      stepId,
      label: plan.steps.find((s) => s.id === stepId)!.name,
    })),
  }) as unknown as Parameters<typeof processHandFinishView>[0]

describe('processHandFinishView', () => {
  it('starts on the nearest step, never jumping to the sign-off (run 747d3606)', () => {
    expect(processHandFinishView(run(['walkthrough', 'code-review', 'sign-off']))).toMatchObject({
      stepName: 'Last fixes',
      commit: 'abc1234',
      toStepId: 'walkthrough',
    })
  })

  it('offers nothing when the run lists no step to move to', () => {
    expect(processHandFinishView(run([]))).toBeUndefined()
  })
})

const storyPlan = {
  steps: [
    { id: 'features:f1', name: 'Add the fonts', kind: 'process' },
    { id: 'features:f2', name: 'Use them in the theme', kind: 'process' },
    { id: 'checks', name: 'Checks', kind: 'check' },
    { id: 'sign-off', name: 'Sign-off', kind: 'gate', gateKind: 'sign-off' },
  ],
}

const storyTargets = [
  { stepId: 'features:f2', label: 'Use them in the theme' },
  { stepId: 'checks', label: 'Checks' },
  { stepId: 'sign-off', label: 'Sign-off', skipsProof: ['Checks'] },
]

const feature = (targets: string[]) =>
  ({ ...run(targets), id: 'feature-run' }) as Parameters<typeof processHandFinishView>[0]

const story = (over: Record<string, unknown> = {}) =>
  ({
    id: 'story-run',
    status: 'parked',
    park: { reason: 'step-failed', stepId: 'features:f1', childRunId: 'feature-run', parkedAt: 9 },
    plan: storyPlan,
    handFinishTargets: storyTargets,
    ...over,
  }) as unknown as Parameters<typeof processHandFinishView>[1] & object

describe('processHandFinishView at a feature’s stop on its story', () => {
  it('lists the feature’s later steps, then the whole run’s, starting on the feature’s nearest', () => {
    const view = processHandFinishView(feature(['code-review', 'sign-off']), story())
    expect(view).toMatchObject({
      stepName: 'Last fixes',
      toStepId: 'code-review',
      whole: { stepName: 'Add the fonts', targets: storyTargets, parkedAt: 9 },
    })
    expect(view!.targets.map((t) => t.stepId)).toEqual(['code-review', 'sign-off'])
    expect(processHandFinishStart(view!)).toEqual({ commit: 'abc1234', toStepId: 'code-review' })
  })

  it('starts on the whole run’s first step when the feature has none of its own left', () => {
    const view = processHandFinishView(feature([]), story())!
    expect(view.targets).toEqual([])
    expect(processHandFinishStart(view)).toEqual({
      commit: 'abc1234',
      toStepId: 'features:f2',
      whole: true,
    })
  })

  it('leaves the whole run out when its stop is not this run’s, or it lists nothing', () => {
    const elsewhere = story({ park: { ...story().park, childRunId: 'other-run' } })
    expect(processHandFinishView(feature(['sign-off']), elsewhere)?.whole).toBeUndefined()
    const going = story({ status: 'running' })
    expect(processHandFinishView(feature(['sign-off']), going)?.whole).toBeUndefined()
    const none = story({ handFinishTargets: [] })
    expect(processHandFinishView(feature(['sign-off']), none)?.whole).toBeUndefined()
    expect(processHandFinishView(feature([]), none)).toBeUndefined()
  })

  it('asks about the feature’s step for a whole-run pick, counting the run’s steps in between', () => {
    const view = processHandFinishView(feature(['sign-off']), story())!
    expect(
      processHandFinishConfirm(view, { commit: 'abc1234', toStepId: 'checks', whole: true }),
    ).toBe(PROCESS_HAND_FINISH_COPY.confirm('Add the fonts', 'abc1234', 'Checks', 1))
    expect(processHandFinishConfirm(view, { commit: 'abc1234', toStepId: 'sign-off' })).toBe(
      PROCESS_HAND_FINISH_COPY.confirm('Last fixes', 'abc1234', 'Sign-off', 0),
    )
  })

  it('tells a feature’s step from the whole run’s of the same id in the list', () => {
    const own = processHandFinishPickValue({ toStepId: 'checks' })
    const whole = processHandFinishPickValue({ toStepId: 'checks', whole: true })
    expect(own).not.toBe(whole)
    expect(processHandFinishPick(own)).toEqual({ toStepId: 'checks' })
    expect(processHandFinishPick(whole)).toEqual({ toStepId: 'checks', whole: true })
  })
})

describe('processHandFinishFollowTip', () => {
  const draft = { commit: 'a3f6903', toStepId: 'code-review', note: 'done' }

  it('moves an untouched commit to the tip the branch moved to (run 747d3606)', () => {
    expect(processHandFinishFollowTip(draft, 'a3f6903', 'd84ca0d')).toEqual({
      ...draft,
      commit: 'd84ca0d',
    })
  })

  it('keeps a commit the person typed', () => {
    const typed = { ...draft, commit: 'b0b0b0b' }
    expect(processHandFinishFollowTip(typed, 'a3f6903', 'd84ca0d')).toBe(typed)
  })

  it('keeps the draft while the tip stays', () => {
    expect(processHandFinishFollowTip(draft, 'a3f6903', 'a3f6903')).toBe(draft)
  })
})
