import { describe, expect, it } from 'vitest'

import { FakeProjectsGroups } from './FakeProjectsGroups'
import { FAKE_GROUP_ID, FAKE_GROUPS } from './fixtures/projects'

const missing = (message: string): never => {
  throw new Error(message)
}
const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

describe('FakeProjectsGroups', () => {
  it('starts from the seed, one of its members reference only', () => {
    const groups = new FakeProjectsGroups()
    expect(groups.list()).toEqual(FAKE_GROUPS)
    expect(groups.list()[0]?.referenceOnlyProjects).toEqual(['thefactory-overseer-mobile'])
  })

  it('keeps the reference-only projects a patch sets, each once, and clears them on null', () => {
    const groups = new FakeProjectsGroups()
    const saved = groups.update(
      FAKE_GROUP_ID,
      { referenceOnlyProjects: ['thefactory-ui', 'thefactory-ui'] },
      missing,
      refuse,
    )
    expect(saved.referenceOnlyProjects).toEqual(['thefactory-ui'])
    expect(groups.list()[0]).toEqual(saved)
    const cleared = groups.update(FAKE_GROUP_ID, { referenceOnlyProjects: null }, missing, refuse)
    expect('referenceOnlyProjects' in cleared).toBe(false)
    expect(new FakeProjectsGroups().list()).toEqual(FAKE_GROUPS)
  })

  it('refuses a project the group does not have, and a group it does not hold', () => {
    const groups = new FakeProjectsGroups()
    expect(() =>
      groups.update(FAKE_GROUP_ID, { referenceOnlyProjects: ['wargames'] }, missing, refuse),
    ).toThrow(
      "400 Only a group's own projects can be reference only in it; not in the group: wargames.",
    )
    expect(groups.list()).toEqual(FAKE_GROUPS)
    expect(() => groups.update('nope', {}, missing, refuse)).toThrow("No fake group 'nope'.")
  })
})
