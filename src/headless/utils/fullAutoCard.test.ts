import { describe, expect, it } from 'vitest'
import type { ProcessFullAutoTriggerCheck } from 'thefactory-tools/types'

import {
  fullAutoCards,
  fullAutoCardView,
  fullAutoChatCardView,
  runFullAutoCards,
  runFullAutoScope,
} from './fullAutoCard'
import { FULL_AUTO_COPY, FULL_AUTO_UNDO_REACHED } from './fullAutoCardConstants'
import type { SupervisorAction } from './supervisorPanelTypes'

const clean = (trigger: ProcessFullAutoTriggerCheck['trigger']): ProcessFullAutoTriggerCheck => ({
  trigger,
  fired: false,
  rule: 'clean',
  evidence: [],
})

const ALL_CLEAN: ProcessFullAutoTriggerCheck[] = [
  clean('cost'),
  clean('security'),
  clean('dependency'),
  clean('contract'),
  clean('destructive'),
  clean('expectation'),
]

const SIGN_OFF: SupervisorAction = {
  id: 'fa-1',
  at: 3_000,
  kind: 'full-auto',
  what: 'Full auto answered “Queue panel” with Approve: checks clean',
  runId: 'leg-1',
  rootRunId: 'root-1',
  projectId: 'tools',
  parkedAt: 2_500,
  choice: 'approve',
  fullAuto: {
    stopKind: 'sign-off',
    decision: 'act',
    answer: { choice: 'approve', label: 'Approve as one commit', integration: 'squash' },
    why: 'Checks and review clean; the base has not moved since the checks.',
    evidence: ['checks: 41 passed', 'merge: clean'],
    checks: ALL_CLEAN,
    targetKey: 'root-1:sign-off:approve',
  },
}

const DECLINE: SupervisorAction = {
  id: 'fa-2',
  at: 1_000,
  kind: 'full-auto',
  what: 'Full auto answered “Live check” with Decline',
  runId: 'run-2',
  choice: 'decline',
  result: 'Live checks need a token in CI\nSkip live tests without a token',
  fullAuto: {
    stopKind: 'permission',
    decision: 'act',
    answer: { choice: 'decline', note: 'LIVE_TOKEN is unset, so every test would skip.' },
    why: 'The proof would prove nothing.',
    evidence: ['LIVE_TOKEN unset'],
    checks: [{ ...clean('security'), judged: true }, clean('contract')],
    targetKey: 'run-2:permission:decline',
  },
}

const ESCALATED: SupervisorAction = {
  id: 'fa-3',
  at: 2_000,
  kind: 'asked',
  what: '“Export API” needs you',
  runId: 'run-3',
  rootRunId: 'run-3',
  fullAuto: {
    stopKind: 'plan-gate',
    decision: 'escalate',
    trigger: 'contract',
    why: 'The plan removes a field from a stored type.',
    evidence: [],
    checks: [
      {
        trigger: 'contract',
        fired: true,
        rule: 'persisted-type-narrowed',
        evidence: ['StoryFeature.title removed'],
      },
      clean('security'),
    ],
    targetKey: 'run-3:plan-gate:approve',
  },
}

const PLAIN: SupervisorAction[] = [
  { id: 'p1', at: 4_000, kind: 'answered', what: 'Retried', choice: 'retry' },
  { id: 'p2', at: 5_000, kind: 'asked', what: 'Asked about the base' },
  {
    id: 'p3',
    at: 6_000,
    kind: 'refused',
    what: 'Full auto could not answer',
    fullAuto: { ...SIGN_OFF.fullAuto! },
  },
  { id: 'p4', at: 7_000, kind: 'full-auto', what: 'No record kept' },
]

describe('fullAutoCardView', () => {
  it('shows an approved sign-off past tense with how the work came in, its six checks T1 first, and an undo', () => {
    const card = fullAutoCardView(SIGN_OFF)!
    expect(card.kind).toBe('answered')
    expect(card.stop).toBe('Sign-off')
    expect(card.headline).toBe('Approved · One commit')
    expect(card.why).toBe(SIGN_OFF.fullAuto!.why)
    expect(card.evidence).toEqual(['checks: 41 passed', 'merge: clean'])
    expect(card.checks.map((c) => c.tag)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6'])
    expect(card.checks.map((c) => c.trigger)).toEqual([
      'security',
      'contract',
      'expectation',
      'destructive',
      'dependency',
      'cost',
    ])
    expect(card.checks.every((c) => !c.fired && !c.judged)).toBe(true)
    expect(card.checks[0]!.label).toBe('T1 Security')
    expect(card.undo).toBe('available')
    expect(card.fired).toBeUndefined()
    expect(card.runId).toBe('leg-1')
    expect(card.rootRunId).toBe('root-1')
    expect(card.scope).toEqual({ kind: 'project', projectId: 'tools' })
  })

  it('shows a decline with only the checks recorded, a judged one marked, and what it filed one per line', () => {
    const card = fullAutoCardView(DECLINE)!
    expect(card.headline).toBe('Declined')
    expect(card.stop).toBe('Permission')
    expect(card.checks.map((c) => [c.tag, c.judged])).toEqual([
      ['T1', true],
      ['T2', false],
    ])
    expect(card.filed).toEqual([
      'Live checks need a token in CI',
      'Skip live tests without a token',
    ])
    expect(card.scope).toBeUndefined()
  })

  it('names the trigger of a stop it handed over, with nothing to undo', () => {
    const card = fullAutoCardView(ESCALATED)!
    expect(card.kind).toBe('escalated')
    expect(card.headline).toBe('T2 Contract')
    expect(card.fired).toBe('T2 Contract')
    expect(card.checks.find((c) => c.trigger === 'contract')).toMatchObject({
      fired: true,
      rule: 'persisted-type-narrowed',
      evidence: ['StoryFeature.title removed'],
    })
    expect(card.undo).toBe('none')
  })

  it('reads an undone answer as undone, from the record or from the person’s undo on its way', () => {
    expect(fullAutoCardView({ ...SIGN_OFF, undoneAt: 9_000 })).toMatchObject({
      undo: 'undone',
      undoneAt: 9_000,
    })
    expect(fullAutoCardView(SIGN_OFF, true)!.undo).toBe('undone')
  })

  it.each([
    [{ outcome: 'reparked' as const }, FULL_AUTO_UNDO_REACHED.reparked([])],
    [
      { outcome: 'ran' as const, steps: ['implement', 'checks'] },
      'Already ran: implement, checks. That stays.',
    ],
    [{ outcome: 'ran' as const }, FULL_AUTO_UNDO_REACHED.ran([])],
    [{ outcome: 'merged' as const }, FULL_AUTO_UNDO_REACHED.merged([])],
  ])('says what undoing it reached: %j', (undoOutcome, detail) => {
    expect(fullAutoCardView({ ...SIGN_OFF, undoneAt: 9_000, undoOutcome })!.undoneDetail).toBe(
      detail,
    )
  })

  it('says only that it is undone while the undo is on its way', () => {
    expect(fullAutoCardView(SIGN_OFF, true)!.undoneDetail).toBe(FULL_AUTO_COPY.undoneDetail)
  })

  it('makes no card of what full auto did not decide: plain actions, a refusal, a kind with no record', () => {
    expect(PLAIN.map((a) => fullAutoCardView(a))).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ])
  })

  it('falls back to the answer’s own label, then its choice, for a choice with no past-tense name', () => {
    const answering = (answer: { choice: 'continue' | 'delegate' | 'recover'; label?: string }) =>
      fullAutoCardView({ ...DECLINE, fullAuto: { ...DECLINE.fullAuto!, answer } })!.headline
    expect(answering({ choice: 'continue', label: 'Carry on' })).toBe('Carried on')
    expect(answering({ choice: 'delegate', label: 'Hand it on' })).toBe('Hand it on')
    expect(answering({ choice: 'recover' })).toBe('recover')
  })
})

describe('fullAutoCards', () => {
  it('lists answers and hand-overs newest first, with the undos on their way read as done', () => {
    const cards = fullAutoCards([DECLINE, ...PLAIN, SIGN_OFF, ESCALATED], ['fa-2'])
    expect(cards.map((c) => c.id)).toEqual(['fa-1', 'fa-3', 'fa-2'])
    expect(cards.map((c) => c.undo)).toEqual(['available', 'none', 'undone'])
  })

  it('has nothing for no record', () => {
    expect(fullAutoCards(undefined)).toEqual([])
  })
})

describe('runFullAutoCards', () => {
  it('keeps the cards of a run, as the top-level run or the run that stopped', () => {
    const cards = fullAutoCards([DECLINE, SIGN_OFF, ESCALATED])
    expect(runFullAutoCards(cards, 'root-1').map((c) => c.id)).toEqual(['fa-1'])
    expect(runFullAutoCards(cards, 'leg-1').map((c) => c.id)).toEqual(['fa-1'])
    expect(runFullAutoCards(cards, 'run-2').map((c) => c.id)).toEqual(['fa-2'])
    expect(runFullAutoCards(cards, 'other')).toEqual([])
  })
})

describe('runFullAutoScope', () => {
  const fullAuto = { manager: { autonomy: 'fullAuto' } }
  it('is where full auto answers a top-level run launched on full auto: its own project or group', () => {
    expect(runFullAutoScope({ scope: { kind: 'group', groupId: 'g' }, input: fullAuto })).toEqual({
      kind: 'group',
      groupId: 'g',
    })
    expect(
      runFullAutoScope({ scope: { kind: 'project', projectId: 'tools' }, input: fullAuto }),
    ).toEqual({ kind: 'project', projectId: 'tools' })
  })

  it('is nowhere for a run on another autonomy, with no manager pick, or nested in another run', () => {
    const scope = { kind: 'project' as const, projectId: 'tools' }
    expect(runFullAutoScope({ scope, input: { manager: { autonomy: 'act' } } })).toBeUndefined()
    expect(runFullAutoScope({ scope })).toBeUndefined()
    expect(runFullAutoScope({ scope, input: fullAuto, parentRunId: 'root' })).toBeUndefined()
    expect(runFullAutoScope(undefined)).toBeUndefined()
  })
})

describe('a group run’s own stop', () => {
  const GROUP: SupervisorAction = {
    id: 'fa-group',
    at: 4_000,
    kind: 'full-auto',
    what: 'Full auto answered “Export across projects” with Run this leg again',
    runId: 'group-1',
    rootRunId: 'group-1',
    parkedAt: 3_900,
    fullAuto: {
      stopKind: 'other',
      decision: 'act',
      groupAnswer: { choice: 'retry-leg', label: 'Run this leg again' },
      why: 'Run this leg again: once more, as no trigger fired.',
      evidence: [],
      checks: ALL_CLEAN,
      targetKey: 'full-auto:group-1/leg-a:other:retry-leg',
    },
  }

  it('shows the answer full auto gave it, with its checks and an undo', () => {
    expect(fullAutoCardView(GROUP)).toMatchObject({
      kind: 'answered',
      headline: 'Run this leg again',
      undo: 'available',
    })
  })

  it('names the answer by its choice when it has no label', () => {
    const bare = {
      ...GROUP,
      fullAuto: { ...GROUP.fullAuto!, groupAnswer: { choice: 'retry-leg' as const } },
    }
    expect(fullAutoCardView(bare)!.headline).toBe('retry-leg')
  })
})

describe('fullAutoChatCardView', () => {
  const card = {
    kind: 'full-auto' as const,
    actionId: 'fa-1',
    runId: 'leg-1',
    parkedAt: 2_500,
    at: 3_000,
    record: SIGN_OFF.fullAuto!,
  }

  it('shows the answer a run’s chat was told of, from the scope’s record while it is there', () => {
    const live = fullAutoCardView({ ...SIGN_OFF, undoneAt: 9_000 })!
    expect(fullAutoChatCardView(card, 'root-1', [live])).toBe(live)
  })

  it('shows it as the chat was told while the record is not read, its undo still offered', () => {
    expect(fullAutoChatCardView(card, 'root-1', [])).toMatchObject({
      id: 'fa-1',
      at: 3_000,
      kind: 'answered',
      stop: 'Sign-off',
      runId: 'leg-1',
      rootRunId: 'root-1',
      undo: 'available',
    })
  })
})

describe('FULL_AUTO_COPY', () => {
  it('keeps its words short and never says land', () => {
    for (const words of [
      ...Object.values(FULL_AUTO_COPY),
      ...Object.values(FULL_AUTO_UNDO_REACHED).map((say) => say(['implement'])),
    ]) {
      expect(words.length).toBeLessThan(70)
      expect(words.toLowerCase()).not.toMatch(/\bland/)
    }
  })
})
