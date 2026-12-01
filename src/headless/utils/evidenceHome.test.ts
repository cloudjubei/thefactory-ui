import { describe, expect, it } from 'vitest'

import { evidenceHomeOf, groupOfEvidenceHome } from './evidenceHome'

describe('evidenceHomeOf', () => {
  it("keys a run with a checkout by its project, a group's or a project's", () => {
    expect(evidenceHomeOf({ scope: { kind: 'project', projectId: 'web' }, projectId: 'web' })).toBe(
      'web',
    )
    expect(evidenceHomeOf({ scope: { kind: 'group', groupId: 'g1' }, projectId: 'web' })).toBe(
      'web',
    )
  })

  it("keys a group's run with no checkout by its group", () => {
    expect(evidenceHomeOf({ scope: { kind: 'group', groupId: 'g1' } })).toBe('@group-g1')
  })
})

describe('groupOfEvidenceHome', () => {
  it('reads the group back, and nothing from a project or a bare prefix', () => {
    expect(groupOfEvidenceHome('@group-g1')).toBe('g1')
    expect(groupOfEvidenceHome('web')).toBeUndefined()
    expect(groupOfEvidenceHome('@group-')).toBeUndefined()
  })
})
