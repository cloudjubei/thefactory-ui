import { describe, expect, it, vi } from 'vitest'
import { managerOutcomeView } from './managerCards'
import {
  supervisorFallbackModel,
  supervisorFallbackPick,
  supervisorFallbackSlot,
  supervisorPanelView,
  supervisorRunFinding,
} from './supervisorPanel'
import type { ScopeStop, SupervisorRecord } from './supervisorPanelTypes'

const RECORD: SupervisorRecord = {
  scope: { kind: 'project', projectId: 'tools' },
  enabled: true,
  agent: true,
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
  fallbackModel: { runner: 'cli', cli: 'claude', model: 'claude-sonnet-4-5' },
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
    options: [
      { choice: 'retry', label: 'Fix main first', note: 'A base fix run' },
      { choice: 'continue', label: 'Carry on' },
    ],
  },
  asks: [{ actionId: 't1', kind: 'tool', toolName: 'writeFile' }],
  manager: { on: true, handling: false, escalated: false },
} as ScopeStop

describe('supervisorPanelView', () => {
  it('reads the switch on, with what it means and the fallback model', () => {
    const view = supervisorPanelView(RECORD, [])
    expect(view.enabled).toBe(true)
    expect(view.switchLabel).toBe('Supervisor')
    expect(view.switchDetail).toMatch(/^On:/)
    expect(view.fallbackLine).toBe('On a credit stop it moves the run to Sonnet 4.5')
    expect(view.fallbackUses).toBeUndefined()
    expect(view.fallback).toBeUndefined()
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
      { choice: 'retry', label: 'Fix main first', note: 'A base fix run', recommended: true },
      { choice: 'continue', label: 'Carry on', recommended: false },
    ])
  })

  it('shows what the supervisor’s agent found, already-built work flagged, why only when it says more', () => {
    const found = (finding: Record<string, unknown>) =>
      supervisorPanelView(RECORD, [
        { ...STOP, forPerson: { ...STOP.forPerson!, finding } } as ScopeStop,
      ]).asks[0]?.finding
    expect(
      found({
        kind: 'already-built',
        summary: 'Shipped on dev in 4f2a.',
        why: 'Commit 4f2a sends images to each CLI.',
        from: 'call',
        at: 1,
      }),
    ).toEqual({
      alreadyBuilt: true,
      label: 'Already built',
      summary: 'Shipped on dev in 4f2a.',
      why: 'Commit 4f2a sends images to each CLI.',
    })
    expect(
      found({
        kind: 'recommend',
        summary: 'Approving stands.',
        why: 'Approving stands.',
        from: 'text',
        at: 1,
      }),
    ).toEqual({ alreadyBuilt: false, label: 'Agent found', summary: 'Approving stands.' })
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
})

const OVERSEER: SupervisorRecord = {
  scope: { kind: 'overseer' },
  enabled: true,
  agent: true,
  actions: [],
}

describe('supervisorPanelView — the Overseer’s fallback model', () => {
  it('offers the picker on the Overseer only, saying a credit stop waits when none is set', () => {
    const view = supervisorPanelView(OVERSEER, [])
    expect(view.fallback).toEqual({ pick: { api: false } })
    expect(view.fallbackLine).toBe('No fallback model: a credit stop waits for you.')
    expect(view.fallbackUses).toBeUndefined()
    expect(supervisorPanelView({ ...RECORD, fallbackModel: undefined }, []).fallbackLine).toBe(
      undefined,
    )
  })

  it('reads the fallback set as the chip’s pick, and names it', () => {
    const model = { runner: 'cli' as const, cli: 'codex', model: 'gpt-5', effort: 'high' }
    const view = supervisorPanelView({ ...OVERSEER, fallbackModel: model }, [])
    expect(view.fallback).toEqual({
      model,
      pick: { api: false, cli: 'codex', model: 'gpt-5', effort: 'high' },
    })
    expect(view.fallbackLine).toBe('On a credit stop it moves the run to gpt-5')
    expect(view.fallbackUses).toBe(
      'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
    )
  })

  it('shows the person’s pick over the record while it is on its way, a clear included', () => {
    const set = { ...OVERSEER, fallbackModel: { runner: 'api' as const } }
    expect(supervisorPanelView(set, [], { fallback: null }).fallback).toEqual({
      pick: { api: false },
    })
    const picked = supervisorPanelView(OVERSEER, [], {
      fallback: { runner: 'cli', cli: 'claude-code' },
    })
    expect(picked.fallback?.model).toEqual({ runner: 'cli', cli: 'claude-code' })
    expect(picked.fallbackLine).toBe('On a credit stop it moves the run to Claude Code')
    expect(supervisorPanelView(set, []).fallbackLine).toBe(
      'On a credit stop it moves the run to API',
    )
  })
})

describe('supervisorFallbackPick / supervisorFallbackModel', () => {
  it('reads a model as the chip’s pick and back', () => {
    const cli = { runner: 'cli' as const, cli: 'claude-code', model: 'opus', effort: 'max' }
    expect(supervisorFallbackModel(supervisorFallbackPick(cli))).toEqual(cli)
    expect(supervisorFallbackPick({ runner: 'api', effort: 'low' })).toEqual({
      api: true,
      effort: 'low',
    })
    expect(supervisorFallbackModel({ api: true })).toEqual({ runner: 'api' })
    expect(supervisorFallbackPick(undefined)).toEqual({ api: false })
  })

  it('expresses no login, and nothing for a model without its CLI', () => {
    expect(supervisorFallbackModel({ api: false, cli: 'codex', credentialId: 'login-1' })).toEqual({
      runner: 'cli',
      cli: 'codex',
    })
    expect(supervisorFallbackModel({ api: false, model: 'opus' })).toBeUndefined()
    expect(supervisorFallbackModel({ api: false })).toBeUndefined()
  })
})

describe('supervisorFallbackSlot', () => {
  const CODEX = { runner: 'cli' as const, cli: 'codex', model: 'gpt-5' }

  it('hands the chip the model set', () => {
    const slot = supervisorFallbackSlot(
      { model: CODEX, pick: supervisorFallbackPick(CODEX) },
      () => {},
    )
    expect(slot).toMatchObject({ api: false, cli: 'codex', model: 'gpt-5', effort: undefined })
  })

  it('sets what each pick expresses', () => {
    const set = vi.fn()
    const slot = supervisorFallbackSlot({ model: CODEX, pick: supervisorFallbackPick(CODEX) }, set)
    slot.onPick('gpt-5-mini')
    slot.onPickCli('claude-code', 'login-1', 'opus')
    slot.onPickApi()
    slot.onPickEffort('high')
    expect(set.mock.calls).toEqual([
      [{ runner: 'cli', cli: 'codex', model: 'gpt-5-mini' }],
      [{ runner: 'cli', cli: 'claude-code', model: 'opus' }],
      [{ runner: 'api' }],
      [{ runner: 'cli', cli: 'codex', model: 'gpt-5', effort: 'high' }],
    ])
  })

  it('sets nothing for a pick it cannot express: a model with no CLI set', () => {
    const set = vi.fn()
    const slot = supervisorFallbackSlot({ pick: supervisorFallbackPick(undefined) }, set)
    slot.onPick('opus')
    slot.onPickEffort('high')
    expect(set).not.toHaveBeenCalled()
  })
})

describe('supervisorRunFinding', () => {
  const finding = {
    kind: 'already-built' as const,
    summary: 'On dev in 4f2a.',
    why: 'Commit 4f2a.',
    from: 'plan' as const,
    at: 1,
  }
  const view = supervisorPanelView(RECORD, [
    { ...STOP, forPerson: { ...STOP.forPerson!, finding } } as ScopeStop,
  ])

  it('is what was found on the run’s own stop, at the park it waits at', () => {
    expect(supervisorRunFinding(view, { id: 'r2', park: { parkedAt: 5_000 } })).toEqual({
      alreadyBuilt: true,
      label: 'Already built',
      summary: 'On dev in 4f2a.',
      why: 'Commit 4f2a.',
    })
  })

  it('is nothing for another run, a park it left, or no view', () => {
    expect(supervisorRunFinding(view, { id: 'r1', park: { parkedAt: 5_000 } })).toBeUndefined()
    expect(supervisorRunFinding(view, { id: 'r2', park: { parkedAt: 6_000 } })).toBeUndefined()
    expect(supervisorRunFinding(view, { id: 'r2' })).toBeUndefined()
    expect(supervisorRunFinding(undefined, { id: 'r2', park: { parkedAt: 5_000 } })).toBeUndefined()
  })
})
