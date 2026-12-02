import { describe, expect, it } from 'vitest'
import { isProjectsGroupSignal } from './useProjectsGroupConstellation'

describe('isProjectsGroupSignal', () => {
  it('takes the group’s own signal, with or without a project', () => {
    expect(isProjectsGroupSignal({ groupId: 'g1' }, 'g1')).toBe(true)
    expect(isProjectsGroupSignal({ groupId: 'g1', projectId: 'p' }, 'g1')).toBe(true)
  })

  it('leaves another group’s alone, and anything else', () => {
    expect(isProjectsGroupSignal({ groupId: 'g2' }, 'g1')).toBe(false)
    expect(isProjectsGroupSignal(undefined, 'g1')).toBe(false)
    expect(isProjectsGroupSignal(null, 'g1')).toBe(false)
    expect(isProjectsGroupSignal('g1', 'g1')).toBe(false)
  })
})
