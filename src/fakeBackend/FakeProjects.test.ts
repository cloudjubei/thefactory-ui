import { describe, expect, it } from 'vitest'

import { FakeProjects } from './FakeProjects'
import { FAKE_PROJECT_ID, FAKE_PROJECTS } from './fixtures/projects'

const missing = (message: string): never => {
  throw new Error(message)
}

describe('FakeProjects', () => {
  it('starts from the seed and keeps a project’s saved metadata, replaced whole', () => {
    const projects = new FakeProjects()
    expect(projects.list()).toEqual(FAKE_PROJECTS)
    projects.update('wargames', { metadata: { delivery: { deleteMergedBranches: true } } }, missing)
    const saved = projects.update('wargames', { metadata: { colour: 'red' } }, missing)
    expect(saved.metadata).toEqual({ colour: 'red' })
    expect(projects.list().find(({ id }) => id === 'wargames')).toEqual(saved)
    expect(new FakeProjects().list()).toEqual(FAKE_PROJECTS)
  })

  it('refuses a project it does not hold', () => {
    expect(() => new FakeProjects().update('nope', {}, missing)).toThrow("No fake project 'nope'.")
  })

  it('says whether a project’s merged branches are deleted', () => {
    const projects = new FakeProjects()
    expect(projects.deletesMerged(FAKE_PROJECT_ID)).toBe(true)
    expect(projects.deletesMerged('wargames')).toBe(false)
    expect(projects.deletesMerged('nope')).toBeUndefined()
  })
})
