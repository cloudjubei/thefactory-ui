import { describe, expect, it } from 'vitest'

import { processHandFinishFollowTip, processHandFinishView } from './processHandFinishView'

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
