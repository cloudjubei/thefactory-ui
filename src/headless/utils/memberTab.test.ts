import { describe, expect, it } from 'vitest'
import { memberOptions, memberTabKey, projectTabBase } from './memberTab'

describe('projectTabBase', () => {
  it('opens a project’s own tab under the project', () => {
    expect(projectTabBase('git', { projectId: 'p1' })).toBe('/projects/p1/git')
  })

  it('opens a member’s tab inside its group, under the group’s tab', () => {
    expect(projectTabBase('files', { projectId: 'p 1', groupId: 'g/1' })).toBe(
      '/groups/g%2F1/files/p%201',
    )
    expect(projectTabBase('knowledge', { projectId: 'api', groupId: 'shop' })).toBe(
      '/groups/shop/knowledge/api',
    )
  })

  it('treats a blank group as none', () => {
    expect(projectTabBase('git', { projectId: 'p1', groupId: '' })).toBe('/projects/p1/git')
  })
})

describe('memberTabKey', () => {
  it('names the group tabs that open a member inside the group', () => {
    expect(['files', 'git', 'knowledge'].map(memberTabKey)).toEqual(['files', 'git', 'knowledge'])
  })

  it('is undefined for any other tab', () => {
    for (const tab of ['search', 'home', 'chat', undefined, '']) {
      expect(memberTabKey(tab)).toBeUndefined()
    }
  })
})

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
