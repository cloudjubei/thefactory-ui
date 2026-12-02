import { describe, expect, it } from 'vitest'
import { memberOptions } from './memberTab'

describe('memberOptions', () => {
  const titleOf = (id: string) => id.toUpperCase()

  it('puts every member first, then each by its title in the group’s order', () => {
    expect(memberOptions([{ projectId: 'web' }, { projectId: 'api' }], titleOf)).toEqual([
      { value: '', label: 'All' },
      { value: 'web', label: 'WEB' },
      { value: 'api', label: 'API' },
    ])
  })

  it('carries counts and why a member was not read', () => {
    expect(
      memberOptions(
        [
          { projectId: 'web', count: 3 },
          { projectId: 'api', count: 0, error: 'index busy' },
        ],
        titleOf,
        4,
      ),
    ).toEqual([
      { value: '', label: 'All', count: 4 },
      { value: 'web', label: 'WEB', count: 3 },
      { value: 'api', label: 'API', count: 0, error: 'index busy' },
    ])
  })

  it('is just every member for a group with none', () => {
    expect(memberOptions([], titleOf, 0)).toEqual([{ value: '', label: 'All', count: 0 }])
  })
})
