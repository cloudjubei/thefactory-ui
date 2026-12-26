import { describe, expect, it } from 'vitest'

import { SUPERVISOR_CAUSE_COPY, SUPERVISOR_CAUSE_WAIT_CHOICE } from './supervisorCauseAskConstants'
import type { ScopeCauseAsk } from './supervisorCauseAskTypes'
import {
  runCauseGroupView,
  supervisorAnswerOpensRun,
  supervisorCauseAsks,
  supervisorCauseFor,
  supervisorCauseInvestigationLine,
} from './supervisorCauseAsk'
import type { ScopeStop, SupervisorAskView } from './supervisorPanelTypes'

const SCOPE = { kind: 'project' as const, projectId: 'thefactory-tools' }

function stop(runId: string, over: Partial<ScopeStop> = {}): ScopeStop {
  return {
    runId,
    rootRunId: runId,
    parkedAt: 10,
    reason: 'step-failed',
    stepId: 'checks',
    detail: 'docker: image antigravity:latest not found',
    signature: 's',
    managerHandling: true,
    scope: SCOPE,
    title: `Run ${runId}`,
    stepName: 'Checks',
    asks: [],
    manager: { handling: true, escalated: false },
    causeKey: 'k',
    ...over,
  } as ScopeStop
}

function cause(over: Partial<ScopeCauseAsk> = {}): ScopeCauseAsk {
  return {
    key: 'k',
    kind: 'missing-sandbox-image',
    detail: 'Antigravity sandbox image missing',
    projectId: 'thefactory-tools',
    leadRunId: 'a',
    leadRootRunId: 'a',
    runIds: ['a', 'b', 'c'],
    investigation: { state: 'looking', startedAt: 1_000 },
    fault: { key: 'k', text: 'Antigravity sandbox image missing', seen: 3 },
    spentUsd: 0.18,
    budgetUsd: 1,
    answers: [
      { choice: 'retry', label: 'Try again' },
      { choice: 'abandon', label: 'Stop here' },
    ],
    ...over,
  } as ScopeCauseAsk
}

const STOPS = [stop('a'), stop('b', { stepName: 'Implement' }), stop('c', { stepName: 'Verify' })]

describe('supervisorCauseAsks', () => {
  it('asks the runs on one cause as one card while the manager looks: waiting for it is the pick, every answer for all', () => {
    const [view] = supervisorCauseAsks([cause()], STOPS, [])
    expect(view).toMatchObject({
      key: 'k',
      title: SUPERVISOR_CAUSE_COPY.title(3),
      sub: 'thefactory-tools · Antigravity sandbox image missing',
      count: 3,
      fault: {
        text: 'Antigravity sandbox image missing',
        seen: 3,
        line: SUPERVISOR_CAUSE_COPY.filedProject,
      },
      investigation: { state: 'looking', startedAt: 1_000, spentUsd: 0.18, budgetUsd: 1 },
      question: 'docker: image antigravity:latest not found',
    })
    expect(view!.answers.map((a) => [a.label, a.one.choice, a.one.recommended, !!a.waits])).toEqual(
      [
        [SUPERVISOR_CAUSE_COPY.wait, SUPERVISOR_CAUSE_WAIT_CHOICE, true, true],
        ['Try again — all 3', 'retry', false, false],
        ['Stop here — all 3', 'abandon', false, false],
      ],
    )
    const two = supervisorCauseFor(view!, view!.runs.slice(1))
    expect([two.title, two.count]).toEqual([SUPERVISOR_CAUSE_COPY.title(2), 2])
    expect(two.answers.map((a) => a.label)).toEqual([
      SUPERVISOR_CAUSE_COPY.wait,
      'Try again — all 2',
      'Stop here — all 2',
    ])
    expect(supervisorCauseFor(view!, view!.runs)).toBe(view)
    expect(view!.runs.map((r) => [r.runId, r.where, r.lead])).toEqual([
      ['a', 'Checks', true],
      ['b', 'Implement', false],
      ['c', 'Verify', false],
    ])
    expect(view!.runs[1]!.ask).toMatchObject({
      runId: 'b',
      parkedAt: 10,
      scope: SCOPE,
      answers: [
        { choice: 'retry', label: 'Try again', recommended: true },
        { choice: 'abandon', label: 'Stop here', recommended: false },
      ],
    })
  })

  it('takes the question, finding and the manager’s pick from the lead’s ask once it found the cause', () => {
    const leadAsk = {
      key: 'a:10',
      runId: 'a',
      parkedAt: 10,
      rootRunId: 'a',
      scope: SCOPE,
      scopeLabel: 'thefactory-tools',
      title: 'Run a',
      where: 'Checks',
      question: 'The nightly cleanup removed the image. Rebuild it, then retry?',
      answers: [
        { choice: 'retry', label: 'Rebuild, then retry', recommended: true, pickBy: 'manager' },
        { choice: 'abandon', label: 'Stop here', recommended: false },
      ],
      toolAsks: 0,
      finding: {
        kind: 'ask',
        source: 'manager',
        lead: 'Asks',
        line: 'q',
        options: [],
        evidence: [],
      },
    } as SupervisorAskView
    const [view] = supervisorCauseAsks(
      [cause({ investigation: { state: 'found', startedAt: 1_000, endedAt: 7_000 } })],
      STOPS,
      [leadAsk],
    )
    expect(view!.question).toBe(leadAsk.question)
    expect(view!.finding).toBe(leadAsk.finding)
    expect(view!.answers[0]).toMatchObject({
      label: 'Rebuild, then retry — all 3',
      one: { choice: 'retry', pickBy: 'manager', recommended: true },
    })
    expect(view!.answers.some((a) => a.waits)).toBe(false)
  })

  it('files a group’s fault in its group’s memory, and leaves out a cause none of whose stops it has', () => {
    const group = { kind: 'group' as const, groupId: 'g' }
    const [view] = supervisorCauseAsks(
      [cause({ runIds: ['a', 'b'] })],
      [stop('a', { scope: group }), stop('b', { scope: group })],
      [],
    )
    expect(view!.fault?.line).toBe(SUPERVISOR_CAUSE_COPY.filedGroup)
    expect(view!.sub.startsWith('Group')).toBe(true)
    expect(supervisorCauseAsks([cause({ leadRunId: 'gone' })], STOPS, [])).toEqual([])
  })
})

describe('supervisorCauseInvestigationLine', () => {
  it('says the look as it goes, live: how long, spent of the limit; once found, how long it took and spent', () => {
    expect(
      supervisorCauseInvestigationLine(
        { state: 'looking', startedAt: 0, spentUsd: 0.18, budgetUsd: 1 },
        4 * 60_000,
      ),
    ).toBe('Manager is looking into it · 4m · $0.18 of $1.00')
    expect(
      supervisorCauseInvestigationLine(
        { state: 'found', startedAt: 0, endedAt: 6 * 60_000, spentUsd: 0.31 },
        60 * 60_000,
      ),
    ).toBe('Manager found the cause · 6m · $0.31')
    expect(
      supervisorCauseInvestigationLine({ state: 'looking', startedAt: 0, spentUsd: 0 }, 1_000),
    ).toBe('Manager is looking into it · 0m · $0.00')
  })
})

describe('runCauseGroupView', () => {
  it('reads a run’s cause off its scope’s stops: how many wait with it, the fault, and the other stops', () => {
    const view = runCauseGroupView({ stops: STOPS, causes: [cause()] }, 'b')
    expect(view).toEqual({
      key: 'k',
      count: 3,
      waitingLine: SUPERVISOR_CAUSE_COPY.waitingWith(2),
      fault: {
        text: 'Antigravity sandbox image missing',
        seen: 3,
        line: SUPERVISOR_CAUSE_COPY.filedProject,
      },
      others: [
        { runId: 'a', parkedAt: 10, title: 'Run a', scope: SCOPE },
        { runId: 'c', parkedAt: 10, title: 'Run c', scope: SCOPE },
      ],
    })
    expect(runCauseGroupView({ stops: STOPS, causes: [cause()] }, 'nope')).toBeUndefined()
    expect(runCauseGroupView(undefined, 'a')).toBeUndefined()
  })

  it('knows an answer the run’s page is opened for, which nothing holds back', () => {
    expect(supervisorAnswerOpensRun({ choice: 'delegate' })).toBe(true)
    expect(supervisorAnswerOpensRun({ choice: 'retry' })).toBe(false)
  })
})
