import { describe, expect, it } from 'vitest'
import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'

import {
  processGroupLegSettable,
  processGroupLegSettingsChange,
  processGroupLegSettingsView,
  processGroupWithLegBase,
} from './processGroupLegSettings'

const leg = (id: string, over: Partial<ProcessGroupLeg> = {}): ProcessGroupLeg => ({
  id,
  projectId: 'be',
  storyId: `s-${id}`,
  title: `${id} story`,
  dependsOn: [],
  status: 'blocked',
  ...over,
})

const group = (over: Partial<ProcessGroupRun> = {}): ProcessGroupRun => ({
  id: 'g1',
  groupId: 'factory',
  title: 'Messaging',
  status: 'running',
  buildMode: 'on-branch',
  legs: [
    leg('first', { status: 'at-sign-off' }),
    leg('web', { projectId: 'web' }),
    leg('second', { status: 'start-failed', baseBranch: 'feature/gone', stackAfter: 'first' }),
    leg('third'),
  ],
  startedAt: 0,
  updatedAt: 0,
  ...over,
})

describe('processGroupLegSettable', () => {
  it('offers the settings of a leg not started or failed to start, and of no other', () => {
    const g = group()
    expect(g.legs.map((l) => [l.id, processGroupLegSettable(g, l)])).toEqual([
      ['first', false],
      ['web', true],
      ['second', true],
      ['third', true],
    ])
  })

  it('offers none once the group run ended', () => {
    const g = group({ status: 'cancelled', endedAt: 5 })
    expect(processGroupLegSettable(g, g.legs[1]!)).toBe(false)
  })
})

describe('processGroupLegSettingsView', () => {
  it('starts from where the leg starts now, offering the earlier legs of its project to stack on', () => {
    const g = group()
    expect(processGroupLegSettingsView(g, g.legs[3]!)).toEqual({
      baseBranch: '',
      stackAfter: '',
      stackOptions: [
        { legId: 'first', label: 'first story' },
        { legId: 'second', label: 'second story' },
      ],
    })
    expect(processGroupLegSettingsView(g, g.legs[2]!)).toMatchObject({
      baseBranch: 'feature/gone',
      stackAfter: 'first',
      stackOptions: [{ legId: 'first', label: 'first story' }],
    })
  })

  it('offers nothing to stack on in a group run that merges each leg first, nor to its first leg', () => {
    const g = group({ buildMode: 'merge-first' })
    expect(processGroupLegSettingsView(g, g.legs[3]!).stackOptions).toEqual([])
    const on = group()
    expect(processGroupLegSettingsView(on, on.legs[0]!).stackOptions).toEqual([])
  })
})

describe('processGroupLegSettingsChange', () => {
  const view = { baseBranch: 'feature/gone', stackAfter: 'first', stackOptions: [] }

  it('asks for nothing when nothing differs, spaces aside', () => {
    expect(
      processGroupLegSettingsChange(view, { baseBranch: ' feature/gone ', stackAfter: 'first' }),
    ).toBeUndefined()
  })

  it('asks only for what differs, trimmed', () => {
    expect(
      processGroupLegSettingsChange(view, { baseBranch: ' dev ', stackAfter: 'first' }),
    ).toEqual({ baseBranch: 'dev' })
    expect(
      processGroupLegSettingsChange(view, { baseBranch: 'feature/gone', stackAfter: 'zero' }),
    ).toEqual({ stackAfter: 'zero' })
  })

  it('clears what was emptied', () => {
    expect(processGroupLegSettingsChange(view, { baseBranch: '  ', stackAfter: '' })).toEqual({
      baseBranch: null,
      stackAfter: null,
    })
  })
})

describe('processGroupWithLegBase', () => {
  it('changes that leg alone, leaving the group run it was given as it was', () => {
    const g = group()
    const changed = processGroupWithLegBase(g, 'second', { baseBranch: 'dev', stackAfter: null })
    expect(changed.legs[2]).toMatchObject({ baseBranch: 'dev', status: 'start-failed' })
    expect(changed.legs[2]!.stackAfter).toBeUndefined()
    expect(changed.legs.filter((_, i) => i !== 2)).toEqual(g.legs.filter((_, i) => i !== 2))
    expect(g.legs[2]).toMatchObject({ baseBranch: 'feature/gone', stackAfter: 'first' })
  })
})
