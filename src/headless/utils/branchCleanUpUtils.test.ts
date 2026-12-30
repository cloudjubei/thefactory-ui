import type { BranchCleanUp } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import { BRANCH_CLEAN_UP_COPY as COPY } from './branchCleanUpConstants'
import type { BranchCleanUpState } from './branchCleanUpTypes'
import {
  branchCleanUpKeptLabel,
  branchCleanUpView,
  isBranchCleanUpDrawn,
} from './branchCleanUpUtils'

const NOW = Date.parse('2026-12-29T12:00:00Z')
const day = (iso: string, year = false) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(year ? { year: 'numeric' } : {}),
  })
const LIST: BranchCleanUp = {
  enabled: true,
  confirmed: false,
  baseBranch: 'develop',
  remove: [
    {
      branch: 'feature/a',
      tip: 'a1',
      local: true,
      remote: 'origin',
      mergedAt: '2026-12-21T12:00:00Z',
    },
    { branch: 'feature/b', tip: 'b1', local: false, remote: 'origin' },
    { branch: 'feature/c', tip: 'c1', local: true, mergedAt: '2025-12-21T12:00:00Z' },
  ],
  keep: [{ branch: 'feature/d', reason: 'Open pull request' }],
}
const PAUSED = 'Clean-up is paused: Sample Shop can’t be read, and it may use the same repository.'
const state = (over: Partial<BranchCleanUpState> = {}): BranchCleanUpState => ({
  active: true,
  waiting: false,
  list: LIST,
  ...over,
})

describe('branchCleanUpView', () => {
  it('lists what goes with where it is and when it was merged, and what stays with why', () => {
    expect(branchCleanUpView(state(), NOW)).toEqual({
      kind: 'list',
      remove: [
        {
          branch: 'feature/a',
          detail: `Here and on the remote · merged ${day('2026-12-21T12:00:00Z')}`,
        },
        { branch: 'feature/b', detail: 'On the remote' },
        { branch: 'feature/c', detail: `Here · merged ${day('2025-12-21T12:00:00Z', true)}` },
      ],
      keep: [{ branch: 'feature/d', detail: 'Open pull request' }],
      confirm: {
        label: 'Delete 3 branches',
        branches: [
          { branch: 'feature/a', tip: 'a1' },
          { branch: 'feature/b', tip: 'b1' },
          { branch: 'feature/c', tip: 'c1' },
        ],
      },
      canRetry: false,
    })
  })

  it('leaves out a merge date it cannot read', () => {
    const remove = [{ ...LIST.remove[1]!, mergedAt: 'soon' }]
    expect(branchCleanUpView(state({ list: { ...LIST, remove } }), NOW)).toMatchObject({
      remove: [{ detail: 'On the remote' }],
      confirm: { label: 'Delete 1 branch' },
    })
  })

  it('still asks for one confirmation when there is nothing to delete', () => {
    expect(branchCleanUpView(state({ list: { ...LIST, remove: [] } }), NOW)).toMatchObject({
      note: COPY.nothing,
      confirm: { label: 'Start', branches: [] },
      keep: [{ branch: 'feature/d' }],
    })
  })

  it('shows nothing when off, off on the backend, or confirmed before', () => {
    expect(branchCleanUpView(state({ active: false }), NOW)).toBeUndefined()
    expect(branchCleanUpView(state({ list: { ...LIST, enabled: false } }), NOW)).toBeUndefined()
    expect(branchCleanUpView(state({ list: { ...LIST, confirmed: true } }), NOW)).toBeUndefined()
  })

  it('shows the reading only to someone waiting for it', () => {
    const reading = { list: undefined }
    expect(branchCleanUpView(state(reading), NOW)).toBeUndefined()
    const shown = branchCleanUpView(state({ ...reading, waiting: true }), NOW)
    expect(shown).toMatchObject({ note: COPY.loading, canRetry: false })
    expect(shown).not.toHaveProperty('confirm')
  })

  it('offers to try again, and nothing to confirm, when the branches could not be read', () => {
    const problem = 'The remote could not be reached.'
    for (const failed of [
      state({ list: undefined, readError: problem }),
      state({ list: { ...LIST, remove: [], keep: [], problem } }),
    ]) {
      const view = branchCleanUpView(failed, NOW)
      expect(view).toMatchObject({ problem, canRetry: true, remove: [] })
      expect(view).not.toHaveProperty('confirm')
    }
  })

  it('says why a clean-up confirmed before is paused, with nothing to delete, until it was read again', () => {
    const list = { ...LIST, confirmed: true, remove: [], problem: PAUSED }
    expect(branchCleanUpView(state({ list }), NOW)).toEqual({
      kind: 'paused',
      problem: PAUSED,
      retrying: false,
    })
    expect(branchCleanUpView(state({ list: undefined, paused: PAUSED }), NOW)).toEqual({
      kind: 'paused',
      problem: PAUSED,
      retrying: true,
    })
    expect(
      branchCleanUpView(state({ list: undefined, paused: PAUSED, readError: 'Down.' }), NOW),
    ).toEqual({ kind: 'paused', problem: 'Down.', retrying: false })
    expect(branchCleanUpView(state({ list: { ...list, enabled: false } }), NOW)).toBeUndefined()
  })

  it('keeps the list beside why a press failed', () => {
    expect(branchCleanUpView(state({ error: 'No.' }), NOW)).toMatchObject({
      problem: 'No.',
      confirm: {
        label: 'Delete 3 branches',
        branches: [
          { branch: 'feature/a', tip: 'a1' },
          { branch: 'feature/b', tip: 'b1' },
          { branch: 'feature/c', tip: 'c1' },
        ],
      },
      canRetry: false,
    })
  })

  it('says it is done at once, then what really happened', () => {
    expect(branchCleanUpView(state({ confirmed: { asked: 2 } }), NOW)).toEqual({
      kind: 'done',
      text: '2 branches deleted. New ones go once they’re merged.',
      kept: [],
    })
    const kept = [{ branch: 'feature/b', reason: 'New commits' }]
    expect(
      branchCleanUpView(
        state({ confirmed: { asked: 2, result: { removed: ['feature/a'], kept } } }),
        NOW,
      ),
    ).toEqual({
      kind: 'done',
      text: '1 branch deleted. New ones go once they’re merged.',
      kept: [{ branch: 'feature/b', detail: 'New commits' }],
    })
    expect(
      branchCleanUpView(state({ confirmed: { asked: 1, result: { removed: [], kept } } }), NOW),
    ).toMatchObject({ text: COPY.noneDeleted })
    expect(branchCleanUpView(state({ confirmed: { asked: 0 } }), NOW)).toMatchObject({
      text: COPY.started,
    })
  })
})

describe('branchCleanUpKeptLabel', () => {
  it('says what the press does', () => {
    expect(branchCleanUpKeptLabel(3, false)).toBe('Show the 3 kept, and why')
    expect(branchCleanUpKeptLabel(3, true)).toBe('Hide the 3 kept')
  })
})

describe('isBranchCleanUpDrawn', () => {
  it('holds only for the same branches at the same commits, in any order', () => {
    const [a, b] = [
      { branch: 'a', tip: '1' },
      { branch: 'b', tip: '2' },
    ]
    expect(isBranchCleanUpDrawn([a!, b!], [b!, a!])).toBe(true)
    expect(isBranchCleanUpDrawn([], [])).toBe(true)
    expect(isBranchCleanUpDrawn([a!], [a!, b!])).toBe(false)
    expect(isBranchCleanUpDrawn([a!, b!], [a!])).toBe(false)
    expect(isBranchCleanUpDrawn([a!], [{ ...a!, tip: '9' }])).toBe(false)
  })
})
