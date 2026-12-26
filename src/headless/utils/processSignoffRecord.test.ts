import { describe, expect, it } from 'vitest'
import type { ProcessLedgerEntry, ProcessPlan } from 'thefactory-tools/types'
import { getChatContextKey, processRunChatContext } from 'thefactory-tools/utils'

import { processSignoffDiscussDraft, processSignoffRecord } from './processSignoffRecord'

const workBranch = { name: 'factory/x-1', baseRef: 'system-scope', baseSha: 'a'.repeat(40) }
const ids = {
  id: 'run-1' as const,
  scope: { kind: 'project' as const, projectId: 'p' },
  plan: { steps: [] } as unknown as ProcessPlan,
}

const entry = (id: string, overrides: Partial<ProcessLedgerEntry> = {}): ProcessLedgerEntry => ({
  id,
  stepId: 'sign-off',
  iteration: 1,
  status: 'done',
  outcome: 'failed',
  startedAt: 0,
  ...overrides,
})

const asked = entry('e1', {
  override: { choice: 'request-changes', at: 100, note: 'Fix the format issues' },
})
const proofAsked = entry('e2', {
  override: { choice: 'request-changes', at: 200, requestedProof: ['ui-before-after'] },
})
const closed = entry('e3', { outcome: 'skipped', summary: 'Closed without a decision' })
const approved = entry('e4', {
  outcome: 'passed',
  override: { choice: 'approve', at: 300, integration: 'squash' },
})

it('says a decision it has no words for as it was given', () => {
  const odd = (id: string) =>
    entry(id, {
      override: { choice: 'split-in-two', at: 100 } as unknown as ProcessLedgerEntry['override'],
    })
  const record = processSignoffRecord(
    {
      ...ids,
      stopAnswers: [{ entryId: 'e1', choice: 'ask-later', note: 'Then.', at: 50 }],
    } as unknown as Parameters<typeof processSignoffRecord>[0],
    { entries: [odd('e1')] } as unknown as Parameters<typeof processSignoffRecord>[1],
  )
  expect(record?.latest).toMatchObject({ label: 'split-in-two', tone: 'empty' })
  expect(record?.earlier[0]).toMatchObject({ label: 'ask-later', tone: 'empty' })
})

describe('processSignoffRecord of a run that changed nothing in the repo', () => {
  const DONE = 'Done — nothing changed in the repo.'
  const merged = entry('e1', {
    outcome: 'passed',
    override: { choice: 'approve', at: 300, integration: 'merge' },
  })
  const wayless = entry('e1', {
    outcome: 'passed',
    override: { choice: 'approve', at: 300, committedNothing: true },
  })

  it('says it is done with nothing changed, naming no way it came in by', () => {
    const runs = [
      {
        ...ids,
        workBranch,
        integration: { status: 'already-landed' as const, committedNothing: true as const, at: 1 },
      },
      {
        ...ids,
        workBranch,
        integration: {
          status: 'already-landed' as const,
          mode: 'merge' as const,
          sha: workBranch.baseSha,
          landedBy: { commit: workBranch.baseSha },
          at: 1,
        },
      },
      { ...ids, workBranch, plan: { repoEffects: 'none' as const } },
    ]
    for (const run of runs) {
      for (const decided of [merged, wayless]) {
        const latest = processSignoffRecord(run as never, { entries: [decided] })?.latest
        expect(latest?.integration).toBeUndefined()
        expect(latest?.outcome).toBe(DONE)
      }
    }
  })

  it('says nothing of the repo for a request for changes', () => {
    const asking = entry('e1', { override: { choice: 'request-changes', at: 1, note: 'x' } })
    const run = { ...ids, plan: { repoEffects: 'none' as const } }
    expect(
      processSignoffRecord(run as never, { entries: [asking] })?.latest.outcome,
    ).toBeUndefined()
  })

  it('still names the way for work the branch did commit', () => {
    const run = {
      ...ids,
      workBranch,
      integration: {
        status: 'integrated' as const,
        mode: 'merge' as const,
        sha: 'b'.repeat(40),
        at: 1,
      },
    }
    const latest = processSignoffRecord(run, { entries: [merged] })?.latest
    expect(latest?.integration).toBe('Merge')
    expect(latest?.outcome).toBeUndefined()
  })
})

describe('processSignoffRecord', () => {
  it('leads with the latest decision and lists the earlier ones newest first', () => {
    const record = processSignoffRecord(
      { ...ids, workBranch },
      { entries: [asked, proofAsked, closed, approved] },
    )
    expect(record?.latest).toEqual({
      entryId: 'e4',
      attempt: 4,
      choice: 'approve',
      label: 'Approved',
      tone: 'done',
      at: 300,
      integration: 'Merge as one commit',
    })
    expect(record?.earlier.map((d) => [d.entryId, d.attempt, d.label])).toEqual([
      ['e2', 2, 'Changes requested'],
      ['e1', 1, 'Changes requested'],
    ])
  })

  it('says the approval’s work came in after its merge rebuilt generated files, and where the checks passed', () => {
    const integration = {
      mode: 'squash' as const,
      status: 'integrated' as const,
      sha: 'b'.repeat(40),
      regenerated: ['gen/list.ts'],
      checks: { status: 'passed' as const, summary: 'ok', sha: 'c'.repeat(40), checks: [] },
      at: 400,
    }
    const record = processSignoffRecord(
      { ...ids, workBranch, integration },
      { entries: [asked, approved] },
    )
    expect(record?.latest.outcome).toBe(
      'Merged after regenerating gen/list.ts; checks passed at ccccccc.',
    )
    expect(
      processSignoffRecord({ ...ids, workBranch, integration }, { entries: [approved, asked] })
        ?.latest.outcome,
    ).toBeUndefined()
  })

  it('carries the note and the proof a request for changes required, in words', () => {
    const record = processSignoffRecord({ ...ids, workBranch }, { entries: [asked, proofAsked] })
    expect(record?.latest.requestedProof).toEqual([
      'Require on-screen proof (before/after screens)',
    ])
    expect(record?.earlier[0]?.note).toBe('Fix the format issues')
  })

  it('names no way in for a project with no git of its own', () => {
    const record = processSignoffRecord(
      { ...ids, workBranch: { ...workBranch, shadow: true } },
      { entries: [approved] },
    )
    expect(record?.latest.integration).toBeUndefined()
  })

  it('names no way in for a run without a work branch', () => {
    expect(processSignoffRecord(ids, { entries: [approved] })?.latest.integration).toBeUndefined()
  })

  it('says a rejection as such', () => {
    const rejected = entry('e5', { override: { choice: 'reject', at: 5 } })
    expect(
      processSignoffRecord({ ...ids, workBranch }, { entries: [rejected] })?.latest,
    ).toMatchObject({
      label: 'Rejected',
      tone: 'empty',
    })
  })

  it('says an accepted dropped change as such', () => {
    const accepted = entry('e6', {
      override: { choice: 'accept-dropped-change', at: 6, note: 'dev removed it' },
    })
    expect(
      processSignoffRecord({ ...ids, workBranch }, { entries: [accepted] })?.latest,
    ).toMatchObject({
      label: 'Dropped change accepted',
      tone: 'empty',
      note: 'dev removed it',
    })
  })

  it('says a review accepted with its follow-ups filed as such', () => {
    const accepted = entry('e6', { override: { choice: 'accept-with-follow-ups', at: 6 } })
    expect(
      processSignoffRecord({ ...ids, workBranch }, { entries: [accepted] })?.latest,
    ).toMatchObject({
      label: 'Accepted — follow-ups filed',
      tone: 'empty',
    })
  })

  describe('who decided', () => {
    const run = { ...ids, workBranch }
    const decided = (override: Partial<NonNullable<ProcessLedgerEntry['override']>>) =>
      processSignoffRecord(run, {
        entries: [entry('e7', { override: { choice: 'approve', at: 7, ...override } })],
      })?.latest.decidedBy

    it.each([
      ['web', 'by you · on web'],
      ['desktop', 'by you · on desktop'],
      ['mobile', 'by you · on mobile'],
      ['chat', 'by you · in the agent’s chat'],
      ['feature-question', 'by you · on the feature’s question'],
      ['settings', 'by you · in Settings, by saving a fixed key'],
    ] as const)('names the person and where they decided — %s', (decidedVia, words) => {
      expect(decided({ decidedBy: 'person', decidedVia })).toBe(words)
    })

    it('names the run’s own chat agent and the tool it called, which the person approved', () => {
      expect(
        decided({
          decidedBy: 'agent',
          decidedVia: 'tool',
          toolName: 'proposeRunStart',
          chatContextId: getChatContextKey(processRunChatContext(run)),
        }),
      ).toBe('by the run’s chat agent · proposeRunStart, approved by you')
    })

    it('names another chat’s agent as a chat agent', () => {
      expect(
        decided({
          decidedBy: 'agent',
          decidedVia: 'tool',
          toolName: 'proposeRunStart',
          chatContextId: 'project:p',
        }),
      ).toBe('by a chat agent · proposeRunStart, approved by you')
    })

    it('names the person alone, and the agent alone, when the record says no more', () => {
      expect(decided({ decidedBy: 'person' })).toBe('by you')
      expect(decided({ decidedBy: 'agent', chatContextId: 'project:p' })).toBe('by a chat agent')
    })

    it('names the agent manager for a decision it took on its own', () => {
      expect(
        decided({
          decidedBy: 'manager',
          decidedVia: 'manager',
          toolName: 'answerRunPark',
          chatContextId: 'c',
        }),
      ).toBe('by the agent manager')
    })

    it('says no one for a decision recorded before decisions were attributed', () => {
      expect(decided({})).toBeUndefined()
    })

    it('names who decided each earlier decision too', () => {
      const record = processSignoffRecord(run, {
        entries: [
          entry('e8', {
            override: { choice: 'reject', at: 8, decidedBy: 'person', decidedVia: 'mobile' },
          }),
          approved,
        ],
      })
      expect(record?.earlier[0]?.decidedBy).toBe('by you · on mobile')
      expect(record?.latest.decidedBy).toBeUndefined()
    })
  })

  it('is nothing while no attempt was decided', () => {
    expect(processSignoffRecord({ ...ids, workBranch }, { entries: [closed] })).toBeUndefined()
  })
})

describe('processSignoffDiscussDraft', () => {
  it('quotes the decision and its note for the run’s chat', () => {
    const record = processSignoffRecord({ ...ids, workBranch }, { entries: [asked] })!
    expect(processSignoffDiscussDraft(record.latest)).toBe(
      '> **Sign-off — Changes requested, attempt 1**\n> Fix the format issues\n\n',
    )
  })

  it('quotes every line of a note', () => {
    const multi = entry('e6', { override: { choice: 'reject', at: 1, note: 'one\ntwo' } })
    const record = processSignoffRecord({ ...ids, workBranch }, { entries: [multi] })!
    expect(processSignoffDiscussDraft(record.latest)).toBe(
      '> **Sign-off — Rejected, attempt 1**\n> one\n> two\n\n',
    )
  })

  it('names how approved work came in when there is no note', () => {
    const record = processSignoffRecord({ ...ids, workBranch }, { entries: [approved] })!
    expect(processSignoffDiscussDraft(record.latest)).toBe(
      '> **Sign-off — Approved, attempt 1** · Merge as one commit\n\n',
    )
  })
})

describe('processSignoffRecord of words no attempt of the gate keeps', () => {
  const answer = (over: object) => ({
    reason: 'gate',
    stepId: 'sign-off',
    entryId: 'e1',
    choice: 'update-base',
    note: ' Keep our dates. ',
    at: 250,
    decision: { decidedBy: 'person', decidedVia: 'web' },
    ...over,
  })
  const recordOf = (stopAnswers: object[], entries = [asked, proofAsked]) =>
    processSignoffRecord({ ...ids, workBranch, stopAnswers } as never, { entries })

  it('lists them among the earlier decisions by when they were given, named for what came of them', () => {
    const record = recordOf([
      answer({}),
      answer({ choice: 'approve', at: 150, entryId: 'e2', note: 'Good.' }),
      answer({ choice: 'retry', reason: 'loop-exhausted', at: 90 }),
      answer({ choice: 'continue', reason: 'loop-exhausted', at: 80 }),
    ])!
    expect(record.latest).toMatchObject({ entryId: 'e2', choice: 'request-changes', at: 200 })
    expect(record.earlier.map((d) => [d.at, d.label, d.attempt, d.note])).toEqual([
      [250, 'Base not brought in', 1, 'Keep our dates.'],
      [150, 'Approval put off', 2, 'Good.'],
      [100, 'Changes requested', 1, 'Fix the format issues'],
      [90, 'Request sent', 1, 'Keep our dates.'],
      [80, 'Request taken back', 1, 'Keep our dates.'],
    ])
    expect(record.earlier[0]!.decidedBy).toBe('by you · on web')
  })

  it('leaves out words given at another step, or for work that could not be brought in', () => {
    const elsewhere = [
      answer({ stepId: 'checks', entryId: 'c1' }),
      answer({ stepId: undefined, entryId: undefined, reason: 'integration-failed' }),
    ]
    expect(recordOf(elsewhere)!.earlier.map((d) => d.at)).toEqual([100])
  })

  it('never stands in for the decision: nothing while the gate was not decided', () => {
    expect(recordOf([answer({})], [closed])).toBeUndefined()
  })
})
