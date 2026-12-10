import { describe, expect, it } from 'vitest'

import { groupOwnRunListRequest, groupOwnRuns } from './groupOwnRuns'
import { processRunListQuery } from './processRunListQuery'

describe('groupOwnRunListRequest', () => {
  it('reads the runs the group owns itself, top-level only', () => {
    expect(processRunListQuery(groupOwnRunListRequest('g-osc'))).toEqual({
      groupId: 'g-osc',
      rootOnly: true,
    })
  })
})

describe('groupOwnRuns', () => {
  it('keeps the group’s own runs and leaves out a group run’s legs, which open from their group run', () => {
    const runs: { id: string; groupRunId?: string; alsoProjectIds?: string[] }[] = [
      { id: 'review' },
      { id: 'leg', groupRunId: 'gr-1' },
      { id: 'launched', alsoProjectIds: ['web'] },
    ]
    expect(groupOwnRuns(runs).map((run) => run.id)).toEqual(['review', 'launched'])
  })

  it('is empty for no runs', () => {
    expect(groupOwnRuns([])).toEqual([])
  })
})
