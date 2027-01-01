import { describe, expect, it } from 'vitest'

import { groupReferenceOnlyRows, isReferenceOnly, withReferenceOnly } from './groupReferenceOnly'

describe('isReferenceOnly', () => {
  it('is true only for a project the group lists as reference only', () => {
    expect(isReferenceOnly({ referenceOnlyProjects: ['a'] }, 'a')).toBe(true)
    expect(isReferenceOnly({ referenceOnlyProjects: ['a'] }, 'b')).toBe(false)
    expect(isReferenceOnly({}, 'a')).toBe(false)
    expect(isReferenceOnly(undefined, 'a')).toBe(false)
  })
})

describe('withReferenceOnly', () => {
  it('adds a project once, after the ones already listed', () => {
    expect(withReferenceOnly(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(withReferenceOnly(['a', 'b'], 'a', true)).toEqual(['a', 'b'])
    expect(withReferenceOnly(undefined, 'a', true)).toEqual(['a'])
  })

  it('takes a project out and keeps the others in their order', () => {
    expect(withReferenceOnly(['a', 'b', 'c'], 'b', false)).toEqual(['a', 'c'])
    expect(withReferenceOnly(['a'], 'z', false)).toEqual(['a'])
    expect(withReferenceOnly(undefined, 'a', false)).toEqual([])
  })
})

describe('groupReferenceOnlyRows', () => {
  const projects = [
    { id: 'api', title: 'Shop API', overrides: { title: 'shop-api' } },
    { id: 'ios', title: 'Shop iOS' },
  ]

  it('lists the group’s projects in its order, each by its shown title, with its switch', () => {
    expect(
      groupReferenceOnlyRows(
        { projects: ['ios', 'api'], referenceOnlyProjects: ['api'] },
        projects,
        {},
      ),
    ).toEqual([
      { projectId: 'ios', title: 'Shop iOS', referenceOnly: false },
      { projectId: 'api', title: 'shop-api', referenceOnly: true },
    ])
  })

  it('names a project it does not know by its id', () => {
    expect(groupReferenceOnlyRows({ projects: ['gone'] }, projects, {})).toEqual([
      { projectId: 'gone', title: 'gone', referenceOnly: false },
    ])
  })

  it('shows a switch the person just flipped over what the group holds', () => {
    expect(
      groupReferenceOnlyRows(
        { projects: ['api', 'ios'], referenceOnlyProjects: ['api'] },
        projects,
        { api: false, ios: true },
      ).map((row) => row.referenceOnly),
    ).toEqual([false, true])
  })

  it('has no rows without a group', () => {
    expect(groupReferenceOnlyRows(undefined, projects, {})).toEqual([])
  })
})
