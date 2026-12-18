import { describe, expect, it } from 'vitest'
import type { ProcessDroppedChangeAcceptance } from 'thefactory-tools/types'

import { processDroppedChangeGroups } from './processDroppedChange'
import {
  PROCESS_DROPPED_CHANGE_KEPT,
  PROCESS_DROPPED_CHANGE_WHO,
} from './processDroppedChangeConstants'

const MERGE = 'cf9386d4e2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7'
const OTHER = '0a1b2c3d4e5f60718293a4b5c6d7e8f901234567'
const workBranch = { name: 'factory/approvals-1', baseRef: 'dev', baseSha: 'b'.repeat(40) }

const accepted = (
  over: Partial<ProcessDroppedChangeAcceptance> = {},
): ProcessDroppedChangeAcceptance => ({
  mergeSha: MERGE,
  files: [{ path: 'src/routes/completions.integration.test.ts', kept: 'base' }],
  note: 'dev removed the approval details this test covered, so its test goes too',
  at: 1000,
  stepId: 'checks',
  decidedBy: 'person',
  decidedVia: 'web',
  ...over,
})

describe('processDroppedChangeGroups', () => {
  it('lists nothing for a run that accepted no dropped change', () => {
    expect(processDroppedChangeGroups({})).toEqual([])
    expect(processDroppedChangeGroups({ workBranch, droppedChangesAccepted: [] })).toEqual([])
  })

  it('gives one group per merge: its commit, what it dropped, the reason once, and each file with the side kept', () => {
    expect(
      processDroppedChangeGroups({
        workBranch,
        droppedChangesAccepted: [
          accepted({
            files: [
              { path: 'src/a.ts', kept: 'base' },
              { path: 'src/b.ts', kept: 'work' },
            ],
          }),
        ],
      }),
    ).toEqual([
      {
        key: `${MERGE}:1000`,
        mergeSha: MERGE,
        summary: 'Merge cf9386d: 2 files dropped on purpose (1 of the work’s, 1 of dev’s)',
        reason: 'dev removed the approval details this test covered, so its test goes too',
        files: [
          { path: 'src/a.ts', kept: 'kept dev' },
          { path: 'src/b.ts', kept: 'kept the work' },
        ],
      },
    ])
  })

  it('keeps every merge apart, oldest first', () => {
    const groups = processDroppedChangeGroups({
      workBranch,
      droppedChangesAccepted: [
        accepted({ note: 'first' }),
        accepted({ mergeSha: OTHER, files: [{ path: 'src/c.ts', kept: 'work' }], note: 'second' }),
      ],
    })
    expect(groups.map((g) => [g.summary, g.reason])).toEqual([
      ['Merge cf9386d: 1 file dropped on purpose (the work’s)', 'first'],
      ['Merge 0a1b2c3: 1 file dropped on purpose (dev’s)', 'second'],
    ])
  })

  it('carries the run’s project, for its commit chip', () => {
    const [group] = processDroppedChangeGroups({
      projectId: 'tools',
      workBranch,
      droppedChangesAccepted: [accepted()],
    })
    expect(group?.projectId).toBe('tools')
  })

  it('says a chat agent accepted it, on the person’s approval, when one did', () => {
    const [group] = processDroppedChangeGroups({
      workBranch,
      droppedChangesAccepted: [accepted({ decidedBy: 'agent', decidedVia: 'tool' })],
    })
    expect(group?.reason).toBe(
      'A chat agent, approved by you, accepted it: dev removed the approval details this test covered, so its test goes too',
    )
  })

  it('names the base "the base" when the run has no work branch', () => {
    const {
      decidedBy: _by,
      decidedVia: _via,
      ...unattributed
    } = accepted({
      files: [{ path: 'src/a.ts', kept: 'base' }],
    })
    const [group] = processDroppedChangeGroups({ droppedChangesAccepted: [unattributed] })
    expect(group?.files).toEqual([{ path: 'src/a.ts', kept: 'kept the base' }])
    expect(group?.reason).toBe(
      'dev removed the approval details this test covered, so its test goes too',
    )
  })
})

describe('processDroppedChange constants', () => {
  it('speaks to the person', () => {
    expect(PROCESS_DROPPED_CHANGE_WHO).toEqual({
      person: 'You',
      agent: 'A chat agent, approved by you,',
    })
  })

  it('names the side a file kept', () => {
    expect(PROCESS_DROPPED_CHANGE_KEPT('work', 'dev')).toBe('kept the work')
    expect(PROCESS_DROPPED_CHANGE_KEPT('base', 'dev')).toBe('kept dev')
  })
})
