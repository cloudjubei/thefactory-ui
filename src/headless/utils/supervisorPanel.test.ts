import { describe, expect, it } from 'vitest'
import { managerOutcomeView } from './managerCards'
import { supervisorPanelView } from './supervisorPanel'
import type { ScopeCauseAsk } from './supervisorCauseAskTypes'
import type { ScopeStop, SupervisorRecord } from './supervisorPanelTypes'

const RECORD: SupervisorRecord = {
  scope: { kind: 'project', projectId: 'tools' },
  enabled: true,
  actions: [
    {
      id: 'a1',
      at: 1_000,
      kind: 'answered',
      what: 'Retried Implement after a flaky check',
      runId: 'r1',
      projectId: 'tools',
      choice: 'retry',
      result: 'The step passed on the retry.',
    },
    { id: 'a2', at: 2_000, kind: 'asked', what: 'Asked about the base break', runId: 'r2' },
    { id: 'a3', at: 3_000, kind: 'started', what: 'Started “Queue panel”' },
    {
      id: 'a4',
      at: 4_000,
      kind: 'refused',
      what: 'Could not start “Readiness”',
      result: 'No slot',
    },
  ],
}

const STOP: ScopeStop = {
  runId: 'r2',
  rootRunId: 'r2',
  parkedAt: 5_000,
  reason: 'step-failed',
  stepId: 'implement',
  stepName: 'Implement',
  detail: 'The base branch fails its own checks.',
  signature: 'sig',
  managerHandling: false,
  scope: { kind: 'project', projectId: 'tools' },
  projectId: 'tools',
  title: 'Queue panel',
  forPerson: {
    question: 'main fails its own checks. Fix main first, or carry on?',
    recommended: { choice: 'retry', label: 'Fix main first', note: 'A base fix run' },
    recommendedBy: 'host',
    options: [
      { choice: 'retry', label: 'Fix main first', note: 'A base fix run' },
      { choice: 'continue', label: 'Carry on' },
    ],
  },
  asks: [{ actionId: 't1', kind: 'tool', toolName: 'writeFile' }],
  manager: { on: true, handling: false, escalated: false },
} as ScopeStop

describe('supervisorPanelView', () => {
  it('reads the switch on, with what it means, and nothing of a model', () => {
    const view = supervisorPanelView(RECORD, [])
    expect(view.enabled).toBe(true)
    expect(view.switchLabel).toBe('Supervisor')
    expect(view.switchDetail).toMatch(/^On:/)
    expect(Object.keys(view).sort()).toEqual([
      'actions',
      'asks',
      'causeAsks',
      'enabled',
      'fullAuto',
      'switchDetail',
      'switchLabel',
    ])
  })

  it('reads the switch off, and the person’s pick over the record while it is on its way', () => {
    expect(supervisorPanelView({ ...RECORD, enabled: false }, []).switchDetail).toMatch(/^Off:/)
    expect(supervisorPanelView(RECORD, [], { enabled: false }).enabled).toBe(false)
    expect(supervisorPanelView(undefined, []).enabled).toBe(false)
  })

  it('lists what it did newest first as the manager’s Handled cards, leaving its asks to the asks', () => {
    const view = supervisorPanelView(RECORD, [])
    expect(view.actions.map((a) => a.id)).toEqual(['a4', 'a3', 'a1'])
    const answered = managerOutcomeView(view.actions[2]!.card, view.actions[2]!.standing)
    expect(answered).toMatchObject({
      headline: 'Retried Implement after a flaky check',
      tone: 'handled',
      pill: 'Handled',
      why: 'A routine stop: answered as you would.',
      result: 'The step passed on the retry.',
      did: 'retry',
    })
    const refused = managerOutcomeView(view.actions[0]!.card, view.actions[0]!.standing)
    expect(refused).toMatchObject({ pill: 'Did not help', did: 'start queued work' })
    expect(view.actions[2]).toMatchObject({ runId: 'r1', projectId: 'tools' })
  })

  it('lists each stop it hands over with its question and the recommended answer first', () => {
    const view = supervisorPanelView(RECORD, [
      STOP,
      { ...STOP, runId: 'r3', forPerson: undefined },
      { ...STOP, runId: 'r4', managerHandling: true },
    ])
    expect(view.asks).toHaveLength(1)
    expect(view.asks[0]).toMatchObject({
      runId: 'r2',
      parkedAt: 5_000,
      title: 'Queue panel',
      where: 'Implement',
      question: 'main fails its own checks. Fix main first, or carry on?',
      toolAsks: 1,
    })
    expect(view.asks[0]?.answers).toEqual([
      {
        choice: 'retry',
        label: 'Fix main first',
        note: 'A base fix run',
        recommended: true,
        pickBy: 'host',
      },
      { choice: 'continue', label: 'Carry on', recommended: false },
    ])
  })

  it('shows what the run’s manager found on the stop first, else what its plan shows already built', () => {
    const managerFinding = {
      kind: 'ask' as const,
      question: 'Fix main first?',
      readyAnswer: 'Fix main first',
      options: ['Fix main first', 'Carry on'],
      recommendation: 'The break is on main.',
      evidence: [{ kind: 'commit' as const, ref: '3ebadba8' }],
      at: 1,
    }
    const plan = { summary: 'Shipped on dev in 4f2a.', why: 'Commit 4f2a sends images.', at: 1 }
    const withPlan = { ...STOP, forPerson: { ...STOP.forPerson!, finding: plan } } as ScopeStop
    expect(
      supervisorPanelView(RECORD, [{ ...withPlan, managerAsked: true, managerFinding }]).asks[0]
        ?.finding,
    ).toMatchObject({ kind: 'ask', source: 'manager', readyAnswer: 'Fix main first' })
    expect(supervisorPanelView(RECORD, [withPlan]).asks[0]?.finding).toMatchObject({
      kind: 'already-built',
      source: 'plan',
      line: 'Shipped on dev in 4f2a.',
      detail: 'Commit 4f2a sends images.',
    })
    expect(supervisorPanelView(RECORD, [STOP]).asks[0]?.finding).toBeUndefined()
  })

  it('keeps how each ready approval of a sign-off brings the work in, ignoring a way it does not know', () => {
    const signOff = {
      ...STOP,
      reason: 'gate',
      stepId: 'sign-off',
      stepName: 'Sign-off',
      forPerson: {
        question: 'Approve it, and how?',
        recommended: { choice: 'approve', label: 'Approve as one commit', integration: 'squash' },
        options: [
          { choice: 'approve', label: 'Approve as one commit', integration: 'squash' },
          { choice: 'approve', label: 'Approve and merge', integration: 'merge' },
          { choice: 'approve', label: 'Approve somehow', integration: 'rebase' },
          { choice: 'request-changes', label: 'Request changes' },
        ],
      },
    } as unknown as ScopeStop
    expect(supervisorPanelView(RECORD, [signOff]).asks[0]?.answers).toEqual([
      {
        choice: 'approve',
        label: 'Approve as one commit',
        integration: 'squash',
        recommended: true,
      },
      { choice: 'approve', label: 'Approve and merge', integration: 'merge', recommended: false },
      { choice: 'approve', label: 'Approve somehow', recommended: false },
      { choice: 'request-changes', label: 'Request changes', recommended: false },
    ])
  })

  it('keeps full auto’s answers off the Handled cards and on its own cards, an undo on its way read as done', () => {
    const fullAuto = {
      stopKind: 'permission' as const,
      decision: 'act' as const,
      answer: { choice: 'decline' as const, note: 'Nothing to prove with it.' },
      why: 'Every test would skip.',
      evidence: ['LIVE_TOKEN unset'],
      checks: [],
      targetKey: 'r9:permission:decline',
    }
    const record: SupervisorRecord = {
      ...RECORD,
      actions: [
        ...RECORD.actions,
        { id: 'f1', at: 8_000, kind: 'full-auto', what: 'Declined', runId: 'r9', fullAuto },
      ],
    }
    const view = supervisorPanelView(record, [])
    expect(view.actions.map((a) => a.id)).toEqual(['a4', 'a3', 'a1'])
    expect(view.fullAuto.map((c) => [c.id, c.undo])).toEqual([['f1', 'available']])
    expect(supervisorPanelView(record, [], { undoing: ['f1'] }).fullAuto[0]!.undo).toBe('undone')
    expect(supervisorPanelView(undefined, []).fullAuto).toEqual([])
  })

  it('names the trigger on an ask full auto handed over, and only on that stop', () => {
    const escalation = {
      id: 'e1',
      at: 6_000,
      kind: 'asked' as const,
      what: 'Needs you',
      runId: 'r2',
      parkedAt: 5_000,
      fullAuto: {
        stopKind: 'plan-gate' as const,
        decision: 'escalate' as const,
        trigger: 'dependency' as const,
        why: 'A new package.',
        evidence: [],
        checks: [],
        targetKey: 'r2:plan-gate:approve',
      },
    }
    const earlier = {
      ...escalation,
      id: 'e0',
      parkedAt: 1_000,
      fullAuto: { ...escalation.fullAuto, trigger: 'cost' as const },
    }
    const record: SupervisorRecord = { ...RECORD, actions: [earlier, escalation] }
    expect(supervisorPanelView(record, [STOP]).asks[0]!.trigger).toBe('T5 New dependency')
    expect(supervisorPanelView(RECORD, [STOP]).asks[0]!.trigger).toBeUndefined()
  })

  it('names the stop’s reason when it has no step', () => {
    const view = supervisorPanelView(RECORD, [{ ...STOP, stepName: undefined, stepId: undefined }])
    expect(view.asks[0]?.where).toBe('step-failed')
  })

  it('asks the stops of runs sharing a cause as one card, keeping them out of the single asks', () => {
    const held = { ...STOP, runId: 'r3', rootRunId: 'r3', managerHandling: true, causeKey: 'k' }
    const lead = { ...STOP, causeKey: 'k' }
    const other = { ...STOP, runId: 'r4', rootRunId: 'r4' }
    const cause = {
      key: 'k',
      kind: 'missing-login',
      detail: 'No Codex login',
      projectId: 'tools',
      leadRunId: 'r2',
      leadRootRunId: 'r2',
      runIds: ['r2', 'r3'],
      spentUsd: 0,
      answers: [{ choice: 'retry', label: 'Try again' }],
    } as ScopeCauseAsk
    const view = supervisorPanelView(RECORD, [lead, held, other], {}, [cause])
    expect(view.causeAsks.map((c) => [c.key, c.count])).toEqual([['k', 2]])
    expect(view.causeAsks[0]!.answers[0]!.one.label).toBe('Fix main first')
    expect(view.asks.map((a) => a.runId)).toEqual(['r4'])
    expect(supervisorPanelView(RECORD, [lead]).causeAsks).toEqual([])
  })
})
