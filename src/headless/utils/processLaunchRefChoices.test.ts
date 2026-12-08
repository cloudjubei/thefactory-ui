import { describe, expect, it } from 'vitest'

import type { GitLogCommit, GitUnifiedBranch } from '../api/generated/types.gen'
import {
  filterProcessLaunchRefChoices,
  isProcessLaunchRefPicked,
  processLaunchRefChoices,
  processLaunchRefRows,
  processLaunchRefStep,
  processLaunchRefTyped,
} from './processLaunchRefChoices'
import { PROCESS_LAUNCH_REF_COMMITS } from './processLaunchRefChoicesConstants'

const NOW = Date.UTC(2026, 11, 8, 12, 0)
const HOUR = 3_600_000

const branch = (name: string, over: Partial<GitUnifiedBranch> = {}): GitUnifiedBranch => ({
  name,
  isLocal: true,
  isRemote: false,
  ...over,
})

const commit = (hash: string, subject: string, ago: number): GitLogCommit => ({
  hash,
  parents: [],
  subject,
  authorName: 'Dev',
  authorEmail: 'dev@example.invalid',
  authorDate: NOW - ago,
  refs: [],
})

const SHA_A = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678'
const SHA_B = 'f00dbabe5f60718293a4b5c6d7e8f90123456789'

const SOURCE = {
  branches: [
    branch('zeta', { isLocal: false, isRemote: true }),
    branch('fix/reminder-time'),
    branch('main', { isRemote: true, isDefault: true }),
    branch('dev', { isRemote: true, current: true }),
  ],
  commits: [
    commit(SHA_A, 'Fix the reminder time zone', 3 * HOUR),
    commit(SHA_B, 'Shorter sign-up', 50 * HOUR),
  ],
}

describe('processLaunchRefChoices', () => {
  it('puts branches first: checked out, default, local, then remote only', () => {
    const choices = processLaunchRefChoices(SOURCE, NOW)
    expect(choices.map((c) => c.value)).toEqual([
      'dev',
      'main',
      'fix/reminder-time',
      'zeta',
      SHA_A,
      SHA_B,
    ])
  })

  it('tags the checked out branch and one only the remote has', () => {
    const tags = processLaunchRefChoices(SOURCE, NOW).flatMap((c) =>
      c.kind === 'branch' ? [[c.name, c.tag]] : [],
    )
    expect(tags).toEqual([
      ['dev', 'Current'],
      ['main', undefined],
      ['fix/reminder-time', undefined],
      ['zeta', 'Remote'],
    ])
  })

  it('shapes a commit by its short sha, subject and age, and fills its full sha', () => {
    const [first] = processLaunchRefChoices({ branches: [], commits: SOURCE.commits }, NOW)
    expect(first).toEqual({
      kind: 'commit',
      key: `commit:${SHA_A}`,
      value: SHA_A,
      sha: 'a1b2c3d',
      subject: 'Fix the reminder time zone',
      when: '3h ago',
    })
  })

  it('lists a branch local and remote once, keeping what either says', () => {
    const choices = processLaunchRefChoices(
      {
        branches: [
          branch('main', { isLocal: false, isRemote: true, isDefault: true }),
          branch(' main ', { current: true }),
          branch('  '),
        ],
        commits: [],
      },
      NOW,
    )
    expect(choices).toEqual([
      { kind: 'branch', key: 'branch:main', value: 'main', name: 'main', tag: 'Current' },
    ])
  })

  it('keeps a branch remote only while no entry says it is local', () => {
    const choices = processLaunchRefChoices(
      {
        branches: [
          branch('feature/a', { isLocal: false, isRemote: true }),
          branch('feature/a', { isLocal: false, isRemote: true }),
        ],
        commits: [],
      },
      NOW,
    )
    expect(choices.map((c) => (c.kind === 'branch' ? c.tag : ''))).toEqual(['Remote'])
  })

  it('lists each commit once, and only so many', () => {
    const many = Array.from({ length: PROCESS_LAUNCH_REF_COMMITS + 5 }, (_, at) =>
      commit(`${String(at).padStart(4, '0')}${'0'.repeat(36)}`, `Commit ${at}`, at * HOUR),
    )
    const choices = processLaunchRefChoices(
      { branches: [], commits: [many[0]!, many[0]!, ...many.slice(1), commit('', 'x', 0)] },
      NOW,
    )
    expect(choices).toHaveLength(PROCESS_LAUNCH_REF_COMMITS)
    expect(new Set(choices.map((c) => c.value)).size).toBe(PROCESS_LAUNCH_REF_COMMITS)
  })

  it('offers nothing when the repo answers nothing', () => {
    expect(processLaunchRefChoices({ branches: [], commits: [] }, NOW)).toEqual([])
  })
})

describe('filterProcessLaunchRefChoices', () => {
  const choices = processLaunchRefChoices(SOURCE, NOW)
  const values = (typed: string) =>
    filterProcessLaunchRefChoices(choices, typed).map((c) => c.value)

  it('matches all when nothing is typed', () => {
    expect(values('  ')).toEqual(choices.map((c) => c.value))
  })

  it('matches a branch name and a commit subject alike, branches first', () => {
    expect(values('fix')).toEqual(['fix/reminder-time', SHA_A])
  })

  it('matches a sha, case aside', () => {
    expect(values('F00DBA')).toEqual([SHA_B])
  })

  it('needs every word typed', () => {
    expect(values('reminder zone')).toEqual([SHA_A])
    expect(values('reminder nothing')).toEqual([])
  })

  it('does not match a branch by anything but its name', () => {
    expect(values('remote')).toEqual([])
  })
})

describe('processLaunchRefRows', () => {
  it('heads each kind once, and numbers the choices as they sit', () => {
    const rows = processLaunchRefRows(processLaunchRefChoices(SOURCE, NOW).slice(2, 5))
    expect(rows.map((row) => (row.kind === 'heading' ? row.text : row.at))).toEqual([
      'Branches',
      0,
      1,
      'Recent commits',
      2,
    ])
  })

  it('heads commits alone when no branch matches', () => {
    const rows = processLaunchRefRows(processLaunchRefChoices(SOURCE, NOW).slice(4))
    expect(rows[0]).toEqual({ kind: 'heading', key: 'heading:commit', text: 'Recent commits' })
  })

  it('draws nothing for no choices', () => {
    expect(processLaunchRefRows([])).toEqual([])
  })
})

describe('isProcessLaunchRefPicked', () => {
  const [dev, , , , first] = processLaunchRefChoices(SOURCE, NOW)

  it('knows a branch by its name', () => {
    expect(isProcessLaunchRefPicked(dev!, ' dev ')).toBe(true)
    expect(isProcessLaunchRefPicked(dev!, 'de')).toBe(false)
  })

  it('knows a commit by its sha, or a start of it long enough to tell', () => {
    expect(isProcessLaunchRefPicked(first!, SHA_A)).toBe(true)
    expect(isProcessLaunchRefPicked(first!, 'a1b2c3d')).toBe(true)
    expect(isProcessLaunchRefPicked(first!, 'a1b2')).toBe(false)
  })

  it('knows nothing by an empty ref', () => {
    expect(isProcessLaunchRefPicked(dev!, '')).toBe(false)
  })
})

describe('processLaunchRefStep', () => {
  it('starts at the top going down and at the bottom going up', () => {
    expect(processLaunchRefStep(3, undefined, 1)).toBe(0)
    expect(processLaunchRefStep(3, undefined, -1)).toBe(2)
  })

  it('goes round the ends', () => {
    expect(processLaunchRefStep(3, 2, 1)).toBe(0)
    expect(processLaunchRefStep(3, 0, -1)).toBe(2)
    expect(processLaunchRefStep(3, 1, 1)).toBe(2)
  })

  it('goes nowhere with nothing to go to', () => {
    expect(processLaunchRefStep(0, undefined, 1)).toBeUndefined()
  })
})

describe('processLaunchRefTyped', () => {
  const choices = processLaunchRefChoices(SOURCE, NOW)

  it('offers what is typed when no choice is exactly it', () => {
    expect(processLaunchRefTyped(choices, ' v1.2.0 ')).toBe('v1.2.0')
    expect(processLaunchRefTyped(choices, 'ma')).toBe('ma')
  })

  it('offers nothing for nothing typed, or a choice typed whole', () => {
    expect(processLaunchRefTyped(choices, ' ')).toBeUndefined()
    expect(processLaunchRefTyped(choices, 'main')).toBeUndefined()
  })
})
