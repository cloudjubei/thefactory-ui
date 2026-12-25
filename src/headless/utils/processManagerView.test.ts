import { describe, expect, it } from 'vitest'
import { PROCESS_MANAGER_STATUS_LOOKING } from 'thefactory-tools/constants'
import type {
  ProcessGroupRun,
  ProcessManagerStoryWait,
  ProcessRun,
  ProcessRunManager,
} from 'thefactory-tools/types'

import {
  processGroupRunManagerView,
  processManagerLimitsSummary,
  processManagerWaitRows,
  processRunManagerView,
} from './processManagerView'

function run(over: Partial<ProcessRun> = {}, manager?: ProcessRunManager): ProcessRun {
  return {
    id: 'run-1',
    projectId: 'p',
    scope: { kind: 'project' as const, projectId: 'p' },
    title: 'Story',
    plan: {
      definitionId: 'd',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'd',
      frozenAt: 0,
      steps: [],
      loops: [],
    },
    status: 'parked',
    park: { reason: 'step-failed', stepId: 'implement', message: 'Implement failed.', parkedAt: 1 },
    loopCounts: {},
    ledger: [],
    startedAt: 0,
    updatedAt: 0,
    ...(manager ? { manager } : {}),
    ...over,
  }
}

const turn = { runId: 'run-1', parkedAt: 1, signature: 's', startedAt: 100, chatContextId: 'c' }

describe('processRunManagerView', () => {
  it('names the run’s own model and the default limits when the launch froze nothing', () => {
    expect(processRunManagerView(run({ input: {} }), 200)).toEqual({
      label: 'Manager · API',
      title: 'Manager · API · Act',
      detail: 'Act · 20 turns · $10 · 2h · 5 questions',
    })
  })

  it('says the run’s model when the run names none', () => {
    expect(processRunManagerView(run(), 200).label).toBe('Manager · Run’s model')
  })

  it('names the model, limits and autonomy its launch froze', () => {
    const frozen = run({
      input: {
        manager: {
          model: { runner: 'cli', cli: 'claude-code', model: 'claude-opus-4-1' },
          limits: { turns: 4, spendUsd: 2.5, wallClockMs: 90 * 60_000, questions: 1 },
          autonomy: 'recommend',
        },
      },
    })
    expect(processRunManagerView(frozen, 200)).toEqual({
      label: 'Manager · Opus 4.1',
      title: 'Manager · Opus 4.1 · Recommend',
      detail: 'Recommend · 4 turns · $2.5 · 1h 30m · 1 question',
    })
  })

  it('falls back to the run’s CLI when the manager has no model of its own', () => {
    const onCli = run({
      input: { runner: 'cli', cliRunner: { cli: 'codex' }, manager: { autonomy: 'fullAuto' } },
    })
    expect(processRunManagerView(onCli, 200)).toMatchObject({
      label: 'Manager · Codex',
      detail: expect.stringMatching(/^Full auto · /),
    })
  })

  it('says it is looking while its turn is under way', () => {
    expect(processRunManagerView(run({}, { turn }), 200).status).toEqual({
      state: 'looking',
      text: PROCESS_MANAGER_STATUS_LOOKING,
    })
  })

  it('says it is waiting on you, and for which card, while its turn waits on one', () => {
    const waitingOn = [{ actionId: 'a1', toolName: 'commitGitChanges', kind: 'tool-call', at: 150 }]
    expect(
      processRunManagerView(run({}, { turn: { ...turn, waitingOn } }), 200 + 24 * 3_600_000).status,
    ).toEqual({
      state: 'waiting',
      text: 'Manager is waiting on you: decide its “commitGitChanges” card in the run’s chat.',
    })
  })

  it('says what it is holding the run for', () => {
    const hold = {
      runId: 'run-1',
      parkedAt: 1,
      dependsOn: { kind: 'run' as const, runId: 'fixrun123456' },
      resume: 'retry' as const,
      why: 'red base',
      at: 1,
      until: 2,
    }
    expect(processRunManagerView(run({}, { hold }), 200).status).toEqual({
      state: 'holding',
      text: 'Manager is holding this until run fixrun12 is brought in.',
    })
  })

  it('shows its card when it handed the park to you', () => {
    const view = processRunManagerView(
      run(
        {},
        {
          escalation: {
            runId: 'run-1',
            parkedAt: 1,
            at: 1,
            signature: 's',
            why: 'scope',
            what: 'Implement failed.\nunit: a › b\n',
            found: 'The work belongs to the tools project.',
            tried: ['Retried fresh — Did not help'],
            recommendation: 'File it there.',
            recommendedChoice: 'continue',
            answers: [{ choice: 'continue', why: 'The rest belongs elsewhere.' }],
            moreTries: { verdict: 'pointless', why: 'Each round finds a new regression.' },
          },
        },
      ),
      200,
    )
    expect(view.status).toBeUndefined()
    expect(view.escalation).toEqual({
      reason: 'It is a choice about scope or the product',
      line: 'File it there.',
      handedOn: 'Handed to you just now',
      what: ['Implement failed.', 'unit: a › b'],
      found: 'The work belongs to the tools project.',
      tried: ['Retried fresh — Did not help'],
      recommendation: 'File it there.',
      recommendedChoice: 'continue',
      runId: 'run-1',
      parkedAt: 1,
      answers: [{ choice: 'continue', why: 'The rest belongs elsewhere.' }],
      moreTries: { verdict: 'pointless', why: 'Each round finds a new regression.' },
    })
  })

  it('says which limit it used up when it handed the stop over for its budget', () => {
    const view = processRunManagerView(
      run(
        { input: { manager: { limits: { questions: 5 } } } },
        {
          questions: 5,
          escalation: {
            runId: 'run-1',
            parkedAt: 1,
            at: 1,
            signature: 's',
            why: 'budget',
            what: 'Implement failed.',
            found: 'f',
            tried: [],
            recommendation:
              'Answer this stop yourself, or raise the manager’s limits for runs like it.',
          },
        },
      ),
      200,
    )
    expect(view.escalation?.line).toBe('Handed to you: its 5 questions are used up.')
    expect(view.escalation?.recommendation).toBe(
      'Answer this stop yourself, or raise the manager’s limits for runs like it.',
    )
  })

  it('keeps its recommendation once a raise left no limit used up', () => {
    const view = processRunManagerView(
      run(
        { input: { manager: { limits: { questions: 10 } } } },
        {
          questions: 5,
          escalation: {
            runId: 'run-1',
            parkedAt: 1,
            at: 1,
            signature: 's',
            why: 'budget',
            what: 'w',
            found: 'f',
            tried: [],
            recommendation: 'r',
          },
        },
      ),
      200,
    )
    expect(view.escalation?.line).toBe('r')
  })

  it('hands over no answers when the manager wrote none', () => {
    const view = processRunManagerView(
      run(
        {},
        {
          escalation: {
            runId: 'feature-run',
            parkedAt: 1,
            at: 1,
            signature: 's',
            why: 'judgement',
            what: 'Waiting for your decision.',
            found: 'f',
            tried: [],
            recommendation: 'r',
          },
        },
      ),
      200,
    )
    expect(view.escalation).toMatchObject({ runId: 'feature-run', answers: [] })
    expect(view.escalation?.recommendedChoice).toBeUndefined()
    expect(view.escalation).not.toHaveProperty('moreTries')
  })

  it('shows nothing of a park once the run is at work again', () => {
    const view = processRunManagerView(run({ status: 'running' }, { turn }), 200)
    expect(view.status).toBeUndefined()
    expect(view.escalation).toBeUndefined()
  })

  it('shows its pre-read only while the run waits at its sign-off', () => {
    const preRead = {
      runId: 'run-1',
      parkedAt: 1,
      at: 1,
      summary: 'Small change.',
      items: [{ itemId: 'ny-1', finding: 'Moot.', recommendation: 'Close it.' }],
    }
    const atGate = run(
      { park: { reason: 'gate', stepId: 'sign-off', message: 'm', parkedAt: 1 } },
      { preRead },
    )
    expect(processRunManagerView(atGate, 200).preRead).toEqual({
      summary: 'Small change.',
      items: preRead.items,
    })
    expect(processRunManagerView(run({}, { preRead }), 200).preRead).toBeUndefined()
  })
})

describe('processManagerLimitsSummary', () => {
  it('reads each limit in short, minutes under an hour as minutes', () => {
    expect(
      processManagerLimitsSummary({
        turns: 1,
        spendUsd: 0.5,
        wallClockMs: 45 * 60_000,
        questions: 2,
      }),
    ).toBe('1 turn · $0.5 · 45m · 2 questions')
  })
})

describe('processRunManagerView — how long a stop waited on you', () => {
  it('says how long a stop it handed to you has waited on you', () => {
    const escalated = run(
      {},
      {
        escalation: {
          runId: 'run-1',
          parkedAt: 1,
          at: 1_000,
          signature: 's',
          why: 'scope',
          what: 'Implement failed.',
          found: 'f',
          tried: [],
          recommendation: 'r',
        },
      },
    )
    const later = 1_000 + 3 * 60 * 60 * 1000 + 5 * 60 * 1000
    const view = processRunManagerView(escalated, later)
    expect(view.escalation?.handedOn).toBe('Handed to you 3 hours ago')
    expect(processRunManagerView(escalated, 1_000 + 60_000).escalation?.handedOn).toBe(
      'Handed to you 1 minute ago',
    )
  })
})

describe('processGroupRunManagerView', () => {
  const group = (input?: Record<string, unknown>): Pick<ProcessGroupRun, 'input'> =>
    input ? { input } : {}

  it('names the model, limits and autonomy the group run’s launch froze, as a run’s chip does', () => {
    const frozen = {
      manager: {
        model: { runner: 'cli', cli: 'claude-code', model: 'claude-opus-4-1' },
        limits: { turns: 4, spendUsd: 2.5, wallClockMs: 90 * 60_000, questions: 1 },
        autonomy: 'recommend',
      },
    }
    expect(processGroupRunManagerView(group(frozen))).toEqual({
      label: 'Manager · Opus 4.1',
      title: 'Manager · Opus 4.1 · Recommend',
      detail: 'Recommend · 4 turns · $2.5 · 1h 30m · 1 question',
    })
  })

  it('falls back to the model its legs launch on, then the run’s model', () => {
    expect(
      processGroupRunManagerView(group({ runner: 'cli', cliRunner: { cli: 'codex' } })).label,
    ).toBe('Manager · Codex')
    expect(processGroupRunManagerView(group())).toEqual({
      label: 'Manager · Run’s model',
      title: 'Manager · Run’s model · Act',
      detail: 'Act · 20 turns · $10 · 2h · 5 questions',
    })
  })
})

describe('processManagerWaitRows', () => {
  const story = { projectId: 'demo-api', storyId: 's1', title: 'Serve the menu' }
  const heldOn = (stories: ProcessManagerStoryWait[], seen: string, state: 'waiting' | 'unknown') =>
    processManagerWaitRows(
      run(
        {},
        {
          hold: {
            runId: 'run-1',
            parkedAt: 1,
            dependsOn: { kind: 'story', stories },
            resume: 'resolved',
            why: 'The page needs the route.',
            at: 0,
            checked: { state, seen, at: 0 },
          },
        },
      ),
      3 * 60 * 60_000,
    )[0]

  it('names a prerequisite story once: its reading goes on from its name', () => {
    expect(
      heldOn([story], 'demo-api story “Serve the menu” is done, not merged yet', 'waiting'),
    ).toEqual({
      key: 'run-1:1',
      label: 'demo-api story “Serve the menu”',
      reading: 'is done, not merged yet',
      unread: false,
      since: 'Waiting 3h',
      why: 'The page needs the route.',
      then: 'Then: tell the agent it’s resolved',
    })
  })

  it('says which of several stories the reading is about', () => {
    const other = { ...story, storyId: 's2', title: 'Print the menu' }
    const row = heldOn([story, other], 'demo-api story “Print the menu” is in progress', 'waiting')
    expect(row?.label).toBe('2 stories')
    expect(row?.reading).toBe('demo-api story “Print the menu” is in progress')
  })

  it('keeps a reading that only starts like the label', () => {
    const plain = { projectId: 'demo-api', storyId: 'abc' }
    expect(heldOn([plain], 'demo-api story abcdef is in progress', 'waiting')?.reading).toBe(
      'demo-api story abcdef is in progress',
    )
  })

  it('goes on waiting on a story it cannot read now', () => {
    expect(heldOn([story], 'Story not read', 'unknown')).toMatchObject({
      unread: true,
      reading: 'Story not read · still waiting',
    })
  })
})
