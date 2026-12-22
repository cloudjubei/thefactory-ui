import { describe, expect, it } from 'vitest'
import type {
  ProcessManagerEscalation,
  ProcessManagerFinding,
  ProcessRun,
} from 'thefactory-tools/types'

import {
  runStopFinding,
  stopEvidenceView,
  stopFindingOfManager,
  stopFindingOfPayload,
  stopFindingOfPlan,
} from './stopFinding'
import { STOP_FINDING_COPY } from './stopFindingConstants'

const ACT: ProcessManagerFinding = {
  kind: 'act',
  did: 'Brought dev in and retried Checks',
  why: 'The base moved 3 commits since the checks ran',
  at: 1,
}
const ASK: ProcessManagerFinding = {
  kind: 'ask',
  question: 'Retry on the fallback model?',
  readyAnswer: 'Retry on Sonnet',
  options: ['Retry on Sonnet', 'Wait for credits'],
  recommendation: 'The credits ran out mid-step',
  evidence: [{ kind: 'step', ref: 'checks', label: 'Checks, attempt 2' }],
  at: 2,
}
const BUILT: ProcessManagerFinding = {
  kind: 'already-built',
  evidence: [
    { kind: 'commit', ref: '3ebadba8' },
    { kind: 'file', ref: 'src/queue/queueTypes.ts' },
  ],
  dropSuggestion: 'Drop feature f2: it shipped in 3ebadba8',
  at: 3,
}

describe('stopFindingOfManager', () => {
  it('leads an act with what it did, why below', () => {
    expect(stopFindingOfManager(ACT)).toEqual({
      kind: 'act',
      source: 'manager',
      lead: STOP_FINDING_COPY.lead.act,
      line: ACT.did,
      detail: ACT.why,
      options: [],
      evidence: [],
    })
  })

  it('asks its question with the ready answer first and the others after', () => {
    expect(stopFindingOfManager(ASK)).toEqual({
      kind: 'ask',
      source: 'manager',
      lead: STOP_FINDING_COPY.lead.ask,
      line: ASK.question,
      detail: ASK.recommendation,
      readyAnswer: 'Retry on Sonnet',
      options: ['Wait for credits'],
      evidence: [
        {
          kind: 'step',
          ref: 'checks',
          label: 'Checks, attempt 2',
          head: 'Checks, attempt 2',
          lines: ['checks'],
        },
      ],
    })
  })

  it('flags already-built work with what to drop and each piece of evidence named by its ref', () => {
    expect(stopFindingOfManager(BUILT)).toMatchObject({
      kind: 'already-built',
      lead: STOP_FINDING_COPY.lead['already-built'],
      line: BUILT.dropSuggestion,
      evidence: [
        { kind: 'commit', ref: '3ebadba8', label: '3ebadba8', head: '3ebadba8', lines: [] },
        {
          kind: 'file',
          ref: 'src/queue/queueTypes.ts',
          label: 'src/queue/queueTypes.ts',
          head: 'src/queue/queueTypes.ts',
          lines: [],
        },
      ],
    })
  })

  it('opens a piece of evidence on what it points at: its words when the finding read them, else where it is', () => {
    const [chip] = stopFindingOfManager({
      ...BUILT,
      evidence: [
        { kind: 'commit', ref: 'c1', label: 'dev @ c1', lines: ['Pricing', '2026-12-03'] },
      ],
    }).evidence
    expect(chip).toEqual({
      kind: 'commit',
      ref: 'c1',
      label: 'dev @ c1',
      head: 'dev @ c1',
      lines: ['Pricing', '2026-12-03'],
    })
    expect(stopEvidenceView({ kind: 'file', ref: 'a.ts:3', label: 'a.ts' }).lines).toEqual([
      'a.ts:3',
    ])
  })
})

describe('stopFindingOfPlan', () => {
  it('reads a plan’s finding as already built, its full text only when it says more', () => {
    expect(stopFindingOfPlan({ summary: 'On dev in 4f2a.', why: 'On dev in 4f2a.' })).toEqual({
      kind: 'already-built',
      source: 'plan',
      lead: STOP_FINDING_COPY.lead['already-built'],
      line: 'On dev in 4f2a.',
      options: [],
      evidence: [],
    })
    expect(
      stopFindingOfPlan({ summary: 'On dev.', why: 'Planner: on dev, see 4f2a.' }).detail,
    ).toBe('Planner: on dev, see 4f2a.')
  })
})

describe('stopFindingOfPayload', () => {
  it('reads the manager’s finding off an ask’s payload, else the plan’s, else nothing', () => {
    expect(stopFindingOfPayload({ finding: ASK })?.source).toBe('manager')
    expect(stopFindingOfPayload({ finding: { summary: 'On dev.' }, why: 'More.' })).toMatchObject({
      source: 'plan',
      detail: 'More.',
    })
    expect(stopFindingOfPayload({ finding: { kind: 'ask' } })).toBeUndefined()
    expect(stopFindingOfPayload({})).toBeUndefined()
  })
})

describe('runStopFinding', () => {
  const park = { parkedAt: 50, reason: 'step-failed' as const, message: 'm' }
  const holder = { id: 'child', park } as Pick<ProcessRun, 'id' | 'park'>
  const card = {
    runId: 'child',
    parkedAt: 50,
    at: 60,
    signature: 's',
    why: 'judgement',
    what: 'Checks failed on the base too',
    found: 'f',
    tried: [],
    recommendation: 'Carry on',
  } as ProcessManagerEscalation

  it('reads what the manager found on the stop the run waits at, from the top-level run', () => {
    expect(
      runStopFinding({ manager: { escalation: { ...card, finding: BUILT } } }, holder)?.kind,
    ).toBe('already-built')
    expect(runStopFinding({ manager: { escalation: card } }, holder)).toMatchObject({
      kind: 'ask',
      line: 'Checks failed on the base too',
    })
    expect(
      runStopFinding(
        { manager: { findings: [{ runId: 'child', parkedAt: 50, finding: ACT }] } },
        holder,
      )?.kind,
    ).toBe('act')
  })

  it('has nothing for a run not stopped or a stop it found nothing on', () => {
    expect(runStopFinding({ manager: { escalation: card } }, { id: 'child' })).toBeUndefined()
    expect(runStopFinding({}, holder)).toBeUndefined()
  })
})
