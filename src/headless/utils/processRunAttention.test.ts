import { describe, expect, it } from 'vitest'
import type {
  ProcessLedgerEntry,
  ProcessPark,
  ProcessRun,
  ProcessWaitingAsk,
} from 'thefactory-tools/types'

import {
  isProcessRunHistoryOnly,
  processRunAttentionSection,
  processRunAttentionSections,
  processRunListRow,
  processRunNeedLine,
  processRunWaitingCount,
} from './processRunAttention'
import { PROCESS_RUN_WAITING_TITLE } from './processRunAttentionConstants'
import { processRunBadge, processRunCardView } from './processView'

const SHA = 'a'.repeat(40)
const NOW = 1_000

const entry = (stepId: string, over: Partial<ProcessLedgerEntry> = {}): ProcessLedgerEntry => ({
  id: `${stepId}-${over.iteration ?? 1}-${Math.random()}`,
  stepId,
  iteration: 1,
  status: 'done',
  outcome: 'passed',
  startedAt: 0,
  ...over,
})

const run = (over: Partial<ProcessRun> = {}): ProcessRun => ({
  id: 'r',
  projectId: 'p',
  scope: { kind: 'project' as const, projectId: 'p' },
  title: 'Let unit tests watch their files',
  status: 'running',
  loopCounts: {},
  ledger: [],
  startedAt: 0,
  updatedAt: 0,
  workBranch: { name: 'factory/watch', baseRef: 'main', baseSha: SHA },
  plan: {
    definitionId: 'story',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    steps: [
      { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
      { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
      { id: 'checks', name: 'Checks', kind: 'check' },
      { id: 'code-review', name: 'Code review', kind: 'judge' },
      { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    ],
    loops: [],
    frozenAt: 0,
  },
  ...over,
})

const parked = (park: Partial<ProcessPark>, over: Partial<ProcessRun> = {}): ProcessRun =>
  run({
    status: 'parked',
    park: { reason: 'step-failed', message: 'Stopped.', parkedAt: 0, ...park },
    ...over,
  })

const ask = (over: Partial<ProcessWaitingAsk>): ProcessWaitingAsk => ({
  kind: 'question',
  agent: 'developer',
  title: 'The developer has a question',
  detail: 'Which branch should it merge?',
  ...over,
})

const approved = (over: Partial<ProcessRun> = {}): ProcessRun =>
  run({
    status: 'succeeded',
    ledger: [
      entry('sign-off', {
        override: { choice: 'approve', at: 1, integration: 'merge' },
      }),
    ],
    ...over,
  })

const changesRequested = (note?: string): ProcessRun =>
  run({
    status: 'failed',
    ledger: [
      entry('implement'),
      entry('sign-off', {
        outcome: 'failed',
        override: { choice: 'request-changes', at: 1, ...(note ? { note } : {}) },
      }),
    ],
  })

describe('processRunAttentionSection', () => {
  it('puts a run stopped on a question, an approval or a failure under Needs you', () => {
    expect(processRunAttentionSection(parked({ reason: 'step-waiting', ask: ask({}) }), NOW)).toBe(
      'needs-you',
    )
    expect(
      processRunAttentionSection(parked({ reason: 'loop-exhausted', stepId: 'verify' }), NOW),
    ).toBe('needs-you')
  })

  it('puts a run waiting on work elsewhere under Waiting, saying what it waits on — never Needs you', () => {
    const waiting = parked({
      reason: 'waiting-on-blockers',
      stepId: 'features:f1',
      message: 'Drafts waits on #s18 — it starts by itself once that is done.',
    })
    expect(processRunAttentionSection(waiting, NOW)).toBe('waiting')
    expect(processRunNeedLine(waiting, NOW)).toBe(
      'Drafts waits on #s18 — it starts by itself once that is done.',
    )
    expect(processRunWaitingCount([waiting], NOW)).toBe(0)
    expect(processRunAttentionSection(waiting, NOW, { unread: 0, asks: 1 })).toBe('needs-you')
  })

  it('puts a run waiting for other work before its proof under Waiting, saying what for in the card’s words', () => {
    const waiting = parked(
      {
        reason: 'waiting-on-work',
        stepId: 'checks',
        message: 'Waiting on other work: long words.',
      },
      {
        waitsFor: [{ label: 'ZPH-780', branch: 'zph-780' }],
        wait: { entries: [], since: 0, baseRef: 'dev' },
      },
    )
    expect(processRunAttentionSection(waiting, NOW)).toBe('waiting')
    expect(processRunNeedLine(waiting, NOW)).toMatch(
      /^Waits for ZPH-780 to reach dev before its proof · since .+ · carries on by itself$/,
    )
    expect(processRunWaitingCount([waiting], NOW)).toBe(0)
    expect(processRunBadge(waiting, NOW)).toEqual({ label: 'Waiting', tone: 'queued' })
    expect(processRunCardView(waiting, NOW).body).toEqual({
      text: processRunNeedLine(waiting, NOW),
      tone: 'queued',
    })
  })

  it('says a run waiting on blockers in the chat card by what it waits on, never as a decision', () => {
    const waiting = parked({
      reason: 'waiting-on-blockers',
      stepId: 'features:f1',
      message: 'Drafts waits on #s18 — it starts by itself once that is done.',
    })
    expect(processRunCardView(waiting, NOW).body?.text).toBe(
      'Drafts waits on #s18 — it starts by itself once that is done.',
    )
  })

  it('puts a run at its gate under Sign off', () => {
    expect(processRunAttentionSection(parked({ reason: 'gate', stepId: 'sign-off' }), NOW)).toBe(
      'sign-off',
    )
  })

  it('puts a working or starting run under Running', () => {
    expect(processRunAttentionSection(run({ status: 'running' }), NOW)).toBe('running')
    expect(processRunAttentionSection(run({ status: 'pending' }), NOW)).toBe('running')
  })

  it('puts approved work being merged under Merging', () => {
    expect(
      processRunAttentionSection(
        approved({ integration: { mode: 'merge', status: 'integrating', at: 2 } }),
        NOW,
      ),
    ).toBe('merging')
  })

  it('never puts a run of a process that changes no repo under Merging', () => {
    const stuck = approved({
      status: 'running',
      integration: { mode: 'merge', status: 'integrating', at: 2 },
    })
    const repoFree = { ...stuck, plan: { ...stuck.plan, repoEffects: 'none' as const } }
    expect(processRunAttentionSection(repoFree, NOW)).toBe('running')
  })

  it('never puts an attempt on a branch that committed nothing under Merging', () => {
    const run = approved({
      status: 'running',
      integration: { mode: 'merge', status: 'integrating', committedNothing: true, at: 2 },
    })
    expect(processRunAttentionSection(run, NOW)).toBe('running')
  })

  it('puts approved work that was not merged under Needs you — someone has to try again', () => {
    expect(
      processRunAttentionSection(
        approved({ integration: { mode: 'merge', status: 'failed', at: 2 } }),
        NOW,
      ),
    ).toBe('needs-you')
    expect(processRunAttentionSection(approved(), NOW)).toBe('needs-you')
  })

  it('puts a run ended on a request for changes it can still be sent back for under Needs you', () => {
    expect(processRunAttentionSection(changesRequested('Fix it'), NOW)).toBe('needs-you')
  })

  it.each([
    ['merged', approved({ integration: { mode: 'merge', status: 'integrated', at: 2 } })],
    ['failed on its own', run({ status: 'failed' })],
    ['cancelled', run({ status: 'cancelled' })],
    ['finished with nothing to bring in', run({ status: 'succeeded', workBranch: undefined })],
  ])('has no section for a run that is %s — it is history', (_, r) => {
    expect(processRunAttentionSection(r, NOW)).toBeUndefined()
  })
})

describe('processRunAttentionSection — a wait on someone outside the run', () => {
  const awaiting = (arrived?: { title: string; detail: string; carryOnLabel: string }) =>
    parked({
      reason: 'step-waiting',
      message: 'Waiting on you: Waiting for a reply in Seth’s thread',
      ask: ask({
        kind: 'blocker',
        agent: 'host',
        title: 'Waiting for a reply in Seth’s thread',
        detail: 'Your reply is posted. The run waits for Seth to answer.',
        outside: {
          awaits: 'a reply in Seth’s thread',
          ...(arrived ? { arrived: { ...arrived, at: 5 } } : {}),
        },
      }),
    })
  const replied = () =>
    awaiting({
      title: 'ZPH-804: Seth replied',
      detail: 'Fixed in 702e241e.\nAdded the test.',
      carryOnLabel: 'Start round 2',
    })

  it('puts a run still waiting on someone outside it under Waiting, saying who it waits on', () => {
    const r = awaiting()
    expect(processRunAttentionSection(r, NOW)).toBe('waiting')
    expect(processRunNeedLine(r, NOW)).toBe('Waiting for a reply in Seth’s thread')
    expect(processRunWaitingCount([r], NOW)).toBe(0)
  })

  it('keeps it under Needs you while its own chat asks the person something', () => {
    expect(processRunAttentionSection(awaiting(), NOW, { asks: 1, unread: 0 })).toBe('needs-you')
  })

  it('puts a run whose answer came under Needs you, saying what came and how to carry on', () => {
    const r = replied()
    expect(processRunAttentionSection(r, NOW)).toBe('needs-you')
    expect(processRunNeedLine(r, NOW)).toBe('ZPH-804: Seth replied · Start round 2')
    expect(processRunWaitingCount([r], NOW)).toBe(1)
  })
})

describe('isProcessRunHistoryOnly', () => {
  const finished = { id: 'finished' }
  const section = (...ids: string[]) => ({ runs: ids.map((id) => ({ id })) })

  it('is true for a selected run only History holds', () => {
    expect(isProcessRunHistoryOnly('finished', [finished], [])).toBe(true)
    expect(isProcessRunHistoryOnly('finished', [finished], [section('other')])).toBe(true)
  })

  it('keeps a finished run on Current while a section holds it', () => {
    expect(isProcessRunHistoryOnly('finished', [finished], [section('finished')])).toBe(false)
    expect(
      isProcessRunHistoryOnly('finished', [finished], [section('other'), section('finished')]),
    ).toBe(false)
  })

  it('is false for a run History does not hold, and for no selection', () => {
    expect(isProcessRunHistoryOnly('open', [finished], [section('open')])).toBe(false)
    expect(isProcessRunHistoryOnly('open', [finished], [])).toBe(false)
    expect(isProcessRunHistoryOnly(undefined, [finished], [])).toBe(false)
  })
})

describe('processRunNeedLine — Needs you', () => {
  it('asks for the answer to the question, read from what the agent asked', () => {
    const r = parked({
      reason: 'step-waiting',
      ask: ask({
        detail: 'Which branch should it merge?\n\nBackground: two candidates.',
        request: {
          actionId: 'a1',
          actionKind: 'question',
          args: { question: 'Which branch to merge?', context: 'Two candidates.' },
        },
      }),
    })
    expect(processRunNeedLine(r, NOW)).toBe('Answer: Which branch to merge?')
  })

  it('falls back to the first line of the agent’s words when the question has no arguments', () => {
    const r = parked({
      reason: 'step-waiting',
      ask: ask({ detail: '  Keep the old “Add” button?\n\nIt is used twice.' }),
    })
    expect(processRunNeedLine(r, NOW)).toBe('Answer: Keep the old “Add” button?')
  })

  it.each([
    [
      { actionKind: 'network-unlock', host: 'api.example.com' },
      'Approve: network access to api.example.com',
    ],
    [
      { actionKind: 'install-package', packageName: 'left-pad', ecosystem: 'npm' },
      'Approve: install left-pad',
    ],
    [
      { actionKind: 'external-fetch', url: 'https://example.com/a' },
      'Approve: fetch https://example.com/a',
    ],
    [{ actionKind: 'workspace-limit-raise' }, 'Approve: more workspace space'],
    [{ actionKind: 'project-check-host-consent' }, 'Approve: host checks on this machine'],
    [
      { actionKind: 'host-tool', toolName: 'mcp__thefactory__pushWorkBranch' },
      'Approve: push work branch',
    ],
    [{ actionKind: 'host-tool' }, 'Approve: host tool'],
  ])('asks for the approval the agent is waiting on (%o)', (request, line) => {
    const r = parked({
      reason: 'step-waiting',
      ask: ask({
        kind: 'permission',
        title: 'The developer needs your approval',
        detail: 'Needed to go on.',
        request: { actionId: 'a1', ...request },
      }),
    })
    expect(processRunNeedLine(r, NOW)).toBe(line)
  })

  it('names every request of several still open', () => {
    const item = (actionId: string, host: string, answered = false) => ({
      title: host,
      detail: host,
      request: { actionId, actionKind: 'network-unlock', host },
      ...(answered ? { answer: { choice: 'allow' as const, at: 1 } } : {}),
    })
    const r = parked({
      reason: 'step-waiting',
      ask: ask({
        kind: 'permission',
        title: 'The developer needs 3 approvals',
        detail: 'x',
        items: [item('a', 'a.com', true), item('b', 'b.com'), item('c', 'c.com')],
      }),
    })
    expect(processRunNeedLine(r, NOW)).toBe(
      'Approve: network access to b.com · network access to c.com',
    )
  })

  it('asks to unblock an agent that is blocked, in its own words', () => {
    const r = parked({
      reason: 'step-waiting',
      ask: ask({ kind: 'blocker', detail: 'The emulator will not boot.\n\nWhat it tried: x' }),
    })
    expect(processRunNeedLine(r, NOW)).toBe('Unblock: The emulator will not boot.')
  })

  it('reads the ask a story run mirrors from its feature’s run', () => {
    const r = parked({
      reason: 'step-waiting',
      stepId: 'implement',
      childRunId: 'child',
      ask: ask({ detail: 'Which file?' }),
    })
    expect(processRunNeedLine(r, NOW)).toBe('Answer: Which file?')
  })

  it('counts the attempts of a step that failed more than once', () => {
    const r = parked(
      { reason: 'step-failed', stepId: 'verify' },
      {
        ledger: [
          entry('verify', { outcome: 'failed' }),
          entry('verify', { iteration: 2, outcome: 'failed' }),
        ],
      },
    )
    expect(processRunNeedLine(r, NOW)).toBe('Decide: failed twice on Verify')
    const thrice = parked(
      { reason: 'step-failed', stepId: 'verify' },
      {
        ledger: [1, 2, 3].map((iteration) => entry('verify', { iteration, outcome: 'failed' })),
      },
    )
    expect(processRunNeedLine(thrice, NOW)).toBe('Decide: failed 3 times on Verify')
  })

  it.each([
    [{ reason: 'step-failed' as const, stepId: 'verify' }, 'Decide: Verify did not pass'],
    [{ reason: 'loop-exhausted' as const, stepId: 'verify' }, 'Decide: Verify kept failing'],
    [
      { reason: 'step-errored' as const, stepId: 'implement' },
      'Decide: Implement did not complete',
    ],
    [{ reason: 'step-unchecked' as const, stepId: 'verify' }, 'Decide: Verify checked nothing'],
    [{ reason: 'turn-limit' as const, stepId: 'implement' }, 'Decide: Implement ran out of turns'],
    [
      { reason: 'spend-limit' as const, stepId: 'implement' },
      'Decide: Implement reached its spend limit',
    ],
    [{ reason: 'budget-spent' as const, stepId: 'implement' }, 'Decide: the budget is spent'],
    [
      { reason: 'questions-spent' as const, stepId: 'implement' },
      'Decide: the question limit is reached',
    ],
    [{ reason: 'time-spent' as const, stepId: 'implement' }, 'Decide: the time limit is up'],
    [
      { reason: 'no-steps' as const, message: 'This process has no steps switched on.' },
      'Decide: This process has no steps switched on.',
    ],
  ])('names the decision a stopped step leaves (%o)', (park, line) => {
    expect(processRunNeedLine(parked(park), NOW)).toBe(line)
  })

  it('says a step that failed once did not pass, without counting', () => {
    const r = parked(
      { reason: 'step-failed', stepId: 'verify' },
      { ledger: [entry('verify', { outcome: 'failed' })] },
    )
    expect(processRunNeedLine(r, NOW)).toBe('Decide: Verify did not pass')
  })

  it('names the base branch a conflict is with', () => {
    const r = parked({
      reason: 'step-failed',
      stepId: 'checks',
      baseConflict: { baseRef: 'develop', baseSha: SHA, commits: 3, paths: ['a.ts'] },
    })
    expect(processRunNeedLine(r, NOW)).toBe('Decide: conflicts with develop')
  })

  it('asks to try the merge again when approved work was not merged', () => {
    expect(
      processRunNeedLine(
        approved({ integration: { mode: 'merge', status: 'failed', at: 2 } }),
        NOW,
      ),
    ).toBe('Retry: not merged into main')
    expect(processRunNeedLine(approved(), NOW)).toBe('Retry: not merged into main')
    expect(
      processRunNeedLine(
        approved({ integration: { mode: 'pull-request', status: 'failed', at: 2 } }),
        NOW,
      ),
    ).toBe('Retry: the pull request was not opened')
  })

  it('says it without git words for a project with no git of its own', () => {
    expect(
      processRunNeedLine(
        approved({
          workBranch: { name: 'factory/watch', baseRef: 'main', baseSha: SHA, shadow: true },
          integration: { mode: 'merge', status: 'failed', at: 2 },
        }),
        NOW,
      ),
    ).toBe('Retry: not brought into the project folder')
  })

  it('asks to send back the changes a person requested, with their words', () => {
    expect(processRunNeedLine(changesRequested('Fix the format.'), NOW)).toBe(
      'Send back: “Fix the format.”',
    )
    expect(processRunNeedLine(changesRequested(), NOW)).toBe('Send back: your requested changes')
  })
})

describe('processRunNeedLine — Sign off', () => {
  const atGate = (ledger: ProcessLedgerEntry[]) =>
    parked({ reason: 'gate', stepId: 'sign-off' }, { ledger })

  const check = (status: 'passed' | 'failed' | 'skipped' | 'error', id: string = status) => ({
    id,
    label: id,
    kind: 'command' as const,
    status,
    durationMs: 1,
    summary: status,
  })

  it('says how the checks and the code review came out', () => {
    expect(
      processRunNeedLine(
        atGate([
          entry('checks', { checks: [check('passed', 'a'), check('passed', 'b')] }),
          entry('code-review', { review: { verdict: 'approved' } }),
        ]),
        NOW,
      ),
    ).toBe('Checks 2/2 · review clean')
  })

  it('leaves skipped checks out of the count and counts a failure against it', () => {
    expect(
      processRunNeedLine(
        atGate([
          entry('checks', {
            checks: [check('passed', 'a'), check('failed', 'b'), check('skipped', 'c')],
          }),
        ]),
        NOW,
      ),
    ).toBe('Checks 1/2')
  })

  it('says what the review asked for when it did not approve', () => {
    expect(
      processRunNeedLine(
        atGate([entry('code-review', { review: { verdict: 'changes-requested' } })]),
        NOW,
      ),
    ).toBe('Review asks for changes')
    expect(
      processRunNeedLine(atGate([entry('code-review', { review: { verdict: 'rejected' } })]), NOW),
    ).toBe('Review rejects it')
  })

  it('reads the newest review and checks, not an earlier attempt’s', () => {
    expect(
      processRunNeedLine(
        atGate([
          entry('checks', { checks: [check('failed', 'a')] }),
          entry('code-review', { review: { verdict: 'changes-requested' } }),
          entry('checks', { iteration: 2, checks: [check('passed', 'a')] }),
          entry('code-review', { iteration: 2, review: { verdict: 'approved' } }),
        ]),
        NOW,
      ),
    ).toBe('Checks 1/1 · review clean')
  })

  it('reads the review only from a review step, never a verdict another step carries', () => {
    expect(
      processRunNeedLine(
        atGate([
          entry('code-review', { review: { verdict: 'approved' } }),
          entry('verify', { review: { verdict: 'rejected' } }),
        ]),
        NOW,
      ),
    ).toBe('Review clean')
  })

  it('says it is ready for a decision when nothing was checked or reviewed', () => {
    expect(processRunNeedLine(atGate([]), NOW)).toBe('Ready for your decision')
  })
})

describe('processRunNeedLine — Running and Merging', () => {
  it('names the step it is on', () => {
    const r = run({
      cursor: { stepId: 'implement', iteration: 1 },
      ledger: [entry('implement', { status: 'running', outcome: undefined })],
    })
    expect(processRunNeedLine(r, NOW)).toBe('Implement')
  })

  it('names the attempt when the step is on its second or later', () => {
    const r = run({
      cursor: { stepId: 'implement', iteration: 2 },
      ledger: [
        entry('implement'),
        entry('verify', { outcome: 'failed' }),
        entry('implement', { iteration: 2, status: 'running', outcome: undefined }),
      ],
    })
    expect(processRunNeedLine(r, NOW)).toBe('Implement · attempt 2')
  })

  it('says a run with no step yet is starting', () => {
    expect(processRunNeedLine(run({ status: 'pending' }), NOW)).toBe('Starting')
  })

  it('says where approved work is being merged', () => {
    expect(
      processRunNeedLine(
        approved({ integration: { mode: 'merge', status: 'integrating', at: 2 } }),
        NOW,
      ),
    ).toBe('Merging into main…')
    expect(
      processRunNeedLine(
        approved({
          workBranch: { name: 'factory/watch', baseRef: 'main', baseSha: SHA, shadow: true },
          integration: { mode: 'merge', status: 'integrating', at: 2 },
        }),
        NOW,
      ),
    ).toBe('Bringing the work into the project folder…')
  })
})

describe('processRunNeedLine — history', () => {
  it('is nothing for a run that is done', () => {
    expect(processRunNeedLine(run({ status: 'cancelled' }), NOW)).toBeUndefined()
  })
})

describe('processRunListRow', () => {
  it('marks a round of a goal loop, and no other run', () => {
    const goalRound = { goalId: 'g', goalVersion: 1, goalHash: 'h', loopId: 'l', round: 4 }
    expect(processRunListRow(run({ goalRound }), NOW).loop).toBe(true)
    expect(processRunListRow(run(), NOW).loop).toBe(false)
  })

  it('titles a row by the run’s own title, never its step chain', () => {
    expect(processRunListRow(run(), NOW).title).toBe('Let unit tests watch their files')
  })

  it('falls back to the step chain only when the run has no title', () => {
    expect(processRunListRow(run({ title: '  ' }), NOW).title).toBe(
      'Implement → Verify → Checks → Code review → Sign-off',
    )
  })

  it('carries what the run needs, emphasised when it asks something of the person', () => {
    const row = processRunListRow(parked({ reason: 'step-waiting', ask: ask({}) }), NOW)
    expect(row).toMatchObject({
      section: 'needs-you',
      line: 'Answer: Which branch should it merge?',
      asks: true,
      live: false,
      tone: 'on_hold',
    })
  })

  it('draws a running or merging run as live, and its line as plain', () => {
    expect(processRunListRow(run({ status: 'pending' }), NOW)).toMatchObject({
      live: true,
      asks: false,
    })
    expect(
      processRunListRow(
        approved({ integration: { mode: 'merge', status: 'integrating', at: 2 } }),
        NOW,
      ),
    ).toMatchObject({ live: true, asks: false, section: 'merging' })
    expect(processRunListRow(parked({ reason: 'gate', stepId: 'sign-off' }), NOW)).toMatchObject({
      live: false,
      asks: false,
      tone: 'review',
    })
  })

  it('says a done run’s status and how far it got', () => {
    expect(processRunListRow(run({ status: 'failed' }), NOW)).toMatchObject({
      line: 'Failed · 0/5 steps',
      tone: 'stuck',
      asks: false,
      live: false,
    })
    expect(processRunListRow(run({ status: 'failed' }), NOW).section).toBeUndefined()
  })
})

describe('processRunAttentionSections', () => {
  const needs = parked({ reason: 'step-waiting', ask: ask({}) }, { id: 'n1' })
  const needs2 = changesRequested()
  const signOff = parked({ reason: 'gate', stepId: 'sign-off' }, { id: 's1' })
  const working = run({ id: 'w1' })
  const merging = approved({
    id: 'm1',
    integration: { mode: 'merge', status: 'integrating', at: 2 },
  })

  it('groups the current runs Needs you, Sign off, Running, Merging — keeping their order', () => {
    const sections = processRunAttentionSections(
      [working, merging, needs, signOff, { ...needs2, id: 'n2' }],
      NOW,
    )
    expect(sections.map((s) => [s.id, s.label, s.counted, s.runs.map((r) => r.id)])).toEqual([
      ['needs-you', 'Needs you', true, ['n1', 'n2']],
      ['sign-off', 'Sign off', true, ['s1']],
      ['running', 'Running', false, ['w1']],
      ['merging', 'Merging', false, ['m1']],
    ])
  })

  it('draws each section in the tone its runs’ badges carry', () => {
    const sections = processRunAttentionSections([working, merging, needs, signOff], NOW)
    expect(sections.map((s) => s.tone)).toEqual(
      [needs, signOff, working, merging].map((r) => processRunBadge(r, NOW).tone),
    )
  })

  it('heads Running in the running blue, apart from Sign off’s gold and Merging’s orange', () => {
    const sections = processRunAttentionSections([merging, signOff, working], NOW)
    expect(sections.map((s) => [s.id, s.tone])).toEqual([
      ['sign-off', 'review'],
      ['running', 'running'],
      ['merging', 'working'],
    ])
  })

  it('leaves out a section with no runs, and every run that is history', () => {
    const sections = processRunAttentionSections(
      [signOff, run({ id: 'h', status: 'cancelled' })],
      NOW,
    )
    expect(sections.map((s) => s.id)).toEqual(['sign-off'])
  })

  it('is empty for no runs', () => {
    expect(processRunAttentionSections([], NOW)).toEqual([])
  })
})

describe('processRunWaitingCount', () => {
  it('counts the runs waiting on the person — Needs you and Sign off — and nothing else', () => {
    expect(
      processRunWaitingCount(
        [
          parked({ reason: 'step-waiting', ask: ask({}) }),
          parked({ reason: 'gate', stepId: 'sign-off' }),
          approved({ integration: { mode: 'merge', status: 'failed', at: 2 } }),
          run(),
          approved({ integration: { mode: 'merge', status: 'integrating', at: 2 } }),
          run({ status: 'cancelled' }),
        ],
        NOW,
      ),
    ).toBe(3)
  })

  it('is zero when nothing waits on the person', () => {
    expect(processRunWaitingCount([run(), run({ status: 'succeeded' })], NOW)).toBe(0)
  })
})

describe('PROCESS_RUN_WAITING_TITLE', () => {
  it('says how many runs wait on the person, in the right number', () => {
    expect(PROCESS_RUN_WAITING_TITLE(1)).toBe('1 run waits on you')
    expect(PROCESS_RUN_WAITING_TITLE(3)).toBe('3 runs wait on you')
  })
})

describe('a run whose stop its manager has', () => {
  const turn = { runId: 'r', parkedAt: 0, signature: 's', startedAt: 500, chatContextId: 'c' }
  const nested = parked(
    {
      reason: 'step-waiting',
      stepId: 'implement',
      childRunId: 'child',
      ask: ask({}),
      message: 'Waiting on you: The developer has a question',
    },
    { manager: { claim: { runId: 'child', parkedAt: 0, at: 900 } } },
  )
  const looking = parked({ stepId: 'verify' }, { manager: { turn } })
  const signOffPreRead = parked({ reason: 'gate', stepId: 'sign-off' }, { manager: { turn } })
  const handedOn = parked(
    { stepId: 'verify' },
    {
      manager: {
        turn,
        escalation: {
          runId: 'r',
          parkedAt: 0,
          at: 600,
          signature: 's',
          why: 'judgement',
          what: 'w',
          found: 'f',
          tried: [],
          recommendation: 'x',
        },
      },
    },
  )

  it('sits under Running, reading “Manager on it” in the running tone, live', () => {
    for (const r of [nested, looking, signOffPreRead]) {
      expect(processRunAttentionSection(r, NOW)).toBe('running')
      expect(processRunBadge(r, NOW)).toEqual({ label: 'Manager on it', tone: 'running' })
      expect(processRunListRow(r, NOW)).toMatchObject({
        section: 'running',
        asks: false,
        live: true,
      })
    }
  })

  it('says what the manager is looking at', () => {
    expect(processRunNeedLine(nested, NOW)).toBe(
      'Manager: looking at “The developer has a question”',
    )
    expect(processRunNeedLine(looking, NOW)).toBe('Manager: looking at “Verify”')
  })

  it('counts toward nothing waiting on the person', () => {
    expect(processRunWaitingCount([nested, looking, signOffPreRead], NOW)).toBe(0)
  })

  it('needs the person again once the manager hands it on or its turn goes stale', () => {
    const stale = 500 + 3 * 60 * 60 * 1000
    for (const [r, now] of [
      [handedOn, NOW],
      [looking, stale],
    ] as const) {
      expect(processRunAttentionSection(r, now)).toBe('needs-you')
      expect(processRunBadge(r, now).label).toBe('Needs you')
    }
    expect(processRunAttentionSection(signOffPreRead, stale)).toBe('sign-off')
    expect(processRunWaitingCount([handedOn, looking], stale)).toBe(2)
  })
})

describe('a run whose own chat has news for the person', () => {
  const working = run({ id: 'w' })
  const chats = (news: { unread: number; asks: number }) => new Map([['w', news]])

  it('needs the person while an ask waits in its chat, saying where to answer it', () => {
    const news = chats({ unread: 0, asks: 2 })
    expect(processRunAttentionSection(working, NOW, news.get('w'))).toBe('needs-you')
    expect(processRunNeedLine(working, NOW, news.get('w'))).toBe('Answer: 2 cards in its chat')
    expect(processRunListRow(working, NOW, news.get('w'))).toMatchObject({
      section: 'needs-you',
      asks: true,
      fresh: false,
    })
    expect(processRunWaitingCount([working], NOW, news)).toBe(1)
    expect(processRunAttentionSections([working], NOW, news).map((s) => s.id)).toEqual([
      'needs-you',
    ])
  })

  it('keeps what a stopped run needs as its line, with its chat’s ask on top', () => {
    const stopped = parked({ stepId: 'verify', reason: 'step-failed' }, { id: 'w' })
    expect(processRunNeedLine(stopped, NOW, { unread: 0, asks: 1 })).toBe(
      'Decide: Verify did not pass',
    )
  })

  it('counts a run stopped on an ask once, though the same ask also waits in its chat', () => {
    const stopped = parked({ stepId: 'verify', reason: 'step-waiting' }, { id: 'w' })
    const news = chats({ unread: 1, asks: 1 })
    expect(processRunWaitingCount([stopped], NOW, news)).toBe(1)
    const sections = processRunAttentionSections([stopped], NOW, news)
    expect(sections.map((s) => [s.id, s.runs.length])).toEqual([['needs-you', 1]])
  })

  it('needs the person when its chat asks something even while the manager has the stop', () => {
    const turn = { runId: 'w', parkedAt: 0, signature: 's', startedAt: 500, chatContextId: 'c' }
    const managed = parked({ stepId: 'verify' }, { id: 'w', manager: { turn } })
    expect(processRunAttentionSection(managed, NOW, { unread: 0, asks: 1 })).toBe('needs-you')
  })

  it('marks an unread reply as fresh on its row, leaving where it sits alone', () => {
    const row = processRunListRow(working, NOW, { unread: 1, asks: 0 })
    expect(row).toMatchObject({ section: 'running', fresh: true, asks: false })
    expect(processRunWaitingCount([working], NOW, chats({ unread: 3, asks: 0 }))).toBe(0)
    expect(processRunListRow(working, NOW).fresh).toBe(false)
  })

  it('brings a run that is history back under Needs you while its chat asks something', () => {
    const done = run({ id: 'w', status: 'cancelled' })
    expect(processRunAttentionSection(done, NOW, { unread: 0, asks: 1 })).toBe('needs-you')
    expect(processRunNeedLine(done, NOW, { unread: 0, asks: 1 })).toBe('Answer: a card in its chat')
    expect(processRunAttentionSection(done, NOW, { unread: 2, asks: 0 })).toBeUndefined()
    expect(processRunListRow(done, NOW, { unread: 2, asks: 0 }).fresh).toBe(true)
  })
})

describe('a leg held for its group’s one sign-off', () => {
  const held = (over: Partial<ProcessRun> = {}) =>
    parked(
      { reason: 'gate', stepId: 'sign-off' },
      { input: { groupBuildMode: 'on-branch' }, ...over },
    )

  it('waits, and is neither Needs you nor Sign off', () => {
    expect(processRunAttentionSection(held(), NOW)).toBe('waiting')
    expect(processRunWaitingCount([held()], NOW)).toBe(0)
  })

  it('waits whoever has the stop', () => {
    const managed = held({
      manager: { status: 'looking', stopKey: 'x' } as ProcessRun['manager'],
    })
    expect(processRunAttentionSection(managed, NOW)).toBe('waiting')
  })

  it('still comes to the person for an ask in its own chat', () => {
    expect(processRunAttentionSection(held(), NOW, { asks: 1, unread: 0 })).toBe('needs-you')
  })

  it('says where it is decided, on its row and its badge', () => {
    expect(processRunNeedLine(held(), NOW)).toBe('Waits for the group sign-off')
    expect(processRunListRow(held(), NOW)).toMatchObject({
      section: 'waiting',
      asks: false,
      line: 'Waits for the group sign-off',
    })
    expect(processRunBadge(held(), NOW)).toEqual({ label: 'Group sign-off', tone: 'queued' })
  })

  it('points its chat card at the group sign-off', () => {
    expect(processRunCardView(held(), NOW).body?.text).toBe('Waits for the group sign-off')
  })

  it('leaves a leg signed off on its own run as it was', () => {
    const own = held({ input: { groupBuildMode: 'merge-first' } })
    expect(processRunAttentionSection(own, NOW)).toBe('sign-off')
    expect(processRunBadge(own, NOW).label).toBe('Sign off')
    expect(processRunWaitingCount([own], NOW)).toBe(1)
  })

  it('badges an independent leg Sign off once its group is at hand', () => {
    const group = {
      legs: [
        {
          id: 'ios',
          projectId: 'ios',
          storyId: 's',
          title: 'iOS',
          dependsOn: [],
          status: 'at-sign-off' as const,
        },
        {
          id: 'android',
          projectId: 'android',
          storyId: 't',
          title: 'Android',
          dependsOn: [],
          status: 'running' as const,
        },
      ],
    }
    const ios = held({ groupLegId: 'ios' })
    expect(processRunBadge(ios, NOW, undefined, group).label).toBe('Sign off')
    expect(processRunBadge(ios, NOW).label).toBe('Group sign-off')
  })

  it('counts an on-branch leg stopped anywhere else', () => {
    const stopped = parked(
      { reason: 'step-failed', stepId: 'verify' },
      { input: { groupBuildMode: 'on-branch' } },
    )
    expect(processRunAttentionSection(stopped, NOW)).toBe('needs-you')
  })
})

describe('a stop that waits on a person accepting a request', () => {
  const heldOnRequest = (projectId?: string, park: Partial<ProcessPark> = {}): ProcessRun =>
    parked(
      {
        reason: 'step-waiting',
        ask: ask({ kind: 'blocker', detail: 'Needs the export API.' }),
        ...park,
      },
      {
        manager: {
          releasedHold: {
            runId: 'r',
            parkedAt: 0,
            dependsOn: {
              kind: 'feature-request',
              requestId: 'fr-1',
              ...(projectId ? { projectId } : {}),
            },
            resume: 'resolved',
            stuck: 'with-person',
            releasedAt: 1,
          },
        } as ProcessRun['manager'],
      },
    )
  const lookup = {
    request: (id: string) =>
      id === 'fr-1' ? { title: 'Export API for reports', targetProjectId: 'backend' } : undefined,
    projectTitle: (id: string) => (id === 'backend' ? 'Backend' : undefined),
  }

  it('reads Accept, naming the request and its project, in Needs you', () => {
    const held = heldOnRequest('backend')
    expect(processRunAttentionSection(held, NOW)).toBe('needs-you')
    expect(processRunNeedLine(held, NOW, undefined, lookup)).toBe(
      'Accept: request “Export API for reports” in Backend',
    )
  })

  it('takes the project from the request when the hold did not name it', () => {
    expect(processRunNeedLine(heldOnRequest(), NOW, undefined, lookup)).toBe(
      'Accept: request “Export API for reports” in Backend',
    )
  })

  it('still says what to accept before the request is read', () => {
    expect(processRunNeedLine(heldOnRequest('backend'), NOW)).toBe('Accept: a request in backend')
    expect(processRunNeedLine(heldOnRequest(), NOW)).toBe('Accept: a request')
  })

  it('opens the request’s card from its row, once its project is known', () => {
    expect(processRunListRow(heldOnRequest('backend'), NOW, undefined, lookup)).toMatchObject({
      section: 'needs-you',
      line: 'Accept: request “Export API for reports” in Backend',
      asks: true,
      accept: {
        opens: { type: 'FEATURE_REQUEST', projectId: 'backend', featureRequestId: 'fr-1' },
      },
    })
    expect(processRunListRow(heldOnRequest(), NOW).accept).toBeUndefined()
  })

  it('opens the request’s card in the request’s project when the hold did not name it', () => {
    expect(processRunListRow(heldOnRequest(), NOW, undefined, lookup).accept).toMatchObject({
      opens: { type: 'FEATURE_REQUEST', projectId: 'backend', featureRequestId: 'fr-1' },
    })
  })

  it('reads Accept for a request hold refused before it began, on a stop with no ask', () => {
    const refused = parked(
      { reason: 'step-failed', message: 'Implement failed.' },
      {
        manager: {
          releasedHold: {
            runId: 'r',
            parkedAt: 0,
            dependsOn: { kind: 'feature-request', requestId: 'fr-1', projectId: 'backend' },
            resume: 'update-base',
            stuck: 'with-person',
            releasedAt: 0,
          },
        } as ProcessRun['manager'],
      },
    )
    expect(processRunAttentionSection(refused, NOW)).toBe('needs-you')
    expect(processRunNeedLine(refused, NOW, undefined, lookup)).toBe(
      'Accept: request “Export API for reports” in Backend',
    )
    expect(processRunListRow(refused, NOW, undefined, lookup).accept).toMatchObject({
      opens: { type: 'FEATURE_REQUEST', projectId: 'backend', featureRequestId: 'fr-1' },
    })
  })

  describe('when the request took over another request’s work', () => {
    const handedOn = (takenOverFrom: string[] | undefined, titles: Record<string, string>) => ({
      request: (id: string) =>
        id === 'fr-1'
          ? {
              title: 'Export API for reports',
              targetProjectId: 'backend',
              ...(takenOverFrom ? { takenOverFrom } : {}),
            }
          : titles[id]
            ? { title: titles[id], targetProjectId: 'web' }
            : undefined,
      projectTitle: lookup.projectTitle,
    })

    it('says which request it was handed on from, by title once read', () => {
      const read = handedOn(['fr-0'], { 'fr-0': 'Report export endpoint' })
      expect(processRunNeedLine(heldOnRequest('backend'), NOW, undefined, read)).toBe(
        'Accept: request “Export API for reports” in Backend (handed on from “Report export endpoint”)',
      )
      expect(processRunListRow(heldOnRequest('backend'), NOW, undefined, read)).toMatchObject({
        line: 'Accept: request “Export API for reports” in Backend (handed on from “Report export endpoint”)',
        accept: {
          opens: { type: 'FEATURE_REQUEST', projectId: 'backend', featureRequestId: 'fr-1' },
        },
      })
    })

    it('says it came from another request before the original is read', () => {
      expect(processRunNeedLine(heldOnRequest(), NOW, undefined, handedOn(['fr-0'], {}))).toBe(
        'Accept: request “Export API for reports” in Backend (handed on from another request)',
      )
    })

    it('counts the requests when several were handed on to it', () => {
      const two = handedOn(['fr-0', 'fr-9'], { 'fr-0': 'Report export endpoint' })
      expect(processRunNeedLine(heldOnRequest('backend'), NOW, undefined, two)).toBe(
        'Accept: request “Export API for reports” in Backend (handed on from 2 requests)',
      )
      const three = handedOn(['fr-0', 'fr-8', 'fr-9'], {})
      expect(processRunNeedLine(heldOnRequest('backend'), NOW, undefined, three)).toBe(
        'Accept: request “Export API for reports” in Backend (handed on from 3 requests)',
      )
    })

    it('reads as before when nothing was handed on to it', () => {
      expect(processRunNeedLine(heldOnRequest('backend'), NOW, undefined, handedOn([], {}))).toBe(
        'Accept: request “Export API for reports” in Backend',
      )
      expect(
        processRunNeedLine(heldOnRequest('backend'), NOW, undefined, handedOn(undefined, {})),
      ).toBe('Accept: request “Export API for reports” in Backend')
    })
  })

  it('leaves a later stop of the same run as it reads', () => {
    const later = heldOnRequest('backend', { parkedAt: 9 })
    expect(processRunNeedLine(later, NOW, undefined, lookup)).toBe('Unblock: Needs the export API.')
    expect(processRunListRow(later, NOW, undefined, lookup).accept).toBeUndefined()
  })
})
