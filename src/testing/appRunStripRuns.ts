import type {
  ProcessLedgerEntry,
  ProcessPark,
  ProcessRun,
  ProcessWaitingAsk,
} from 'thefactory-tools/types'
import type { CliRunTranscriptEntry } from '../headless/api/generated'

/** The moments the strip above an app is drawn in. */
export type StripMoment =
  | 'researching'
  | 'writing'
  | 'needs-you'
  | 'several'
  | 'question'
  | 'gate'
  | 'open-only'
  | 'waiting'
  | 'failed'
  | 'stopped'
  | 'finished'

export const STRIP_RUN_ID = 'run-corner-bakery'
export const STRIP_PROJECT_ID = 'corner-bakery'

const at = (hour: number, minute: number) => new Date(2026, 10, 20, hour, minute).getTime()

export const STRIP_STEPS = [
  { id: 'research', name: 'Research', kind: 'agent', agentType: 'researcher' },
  { id: 'numbers', name: 'Set up the numbers', kind: 'agent', agentType: 'researcher' },
  { id: 'check', name: 'You check', kind: 'gate' },
  { id: 'write', name: 'Write the plan', kind: 'agent', agentType: 'researcher' },
  { id: 'challenge', name: 'Challenge it', kind: 'agent', agentType: 'researcher' },
] as ProcessRun['plan']['steps']

/** A step's attempt, done unless its end is left out. */
export function stripEntry(
  stepId: string,
  from: number,
  to?: number,
  extra: Partial<ProcessLedgerEntry> = {},
): ProcessLedgerEntry {
  return {
    id: `${stepId}-1`,
    stepId,
    iteration: 1,
    startedAt: from,
    ...(to === undefined
      ? { status: 'running' as const }
      : { status: 'done' as const, outcome: 'passed' as const, endedAt: to }),
    ...extra,
  }
}

const cliRef = (id: string) => ({
  runRef: { runId: `${id}-record`, liveRunId: id, runner: 'cli' as const },
})

const RESEARCH_DONE = stripEntry('research', at(14, 2), at(14, 9), {
  summary: '41 sources, 45 findings',
  ...cliRef('talk-research'),
})
const NUMBERS_DONE = stripEntry('numbers', at(14, 10), at(14, 14), {
  summary: 'Numbers ready for you to check',
})
const CHECK_DONE = stripEntry('check', at(14, 14), at(14, 30))

/** A one-shot run of a made-up project, at its first step unless told otherwise. */
export function stripRun(over: Partial<ProcessRun> = {}): ProcessRun {
  return {
    id: STRIP_RUN_ID,
    scope: { kind: 'project', projectId: STRIP_PROJECT_ID },
    projectId: STRIP_PROJECT_ID,
    title: 'Corner bakery plan',
    status: 'running',
    loopCounts: {},
    startedAt: at(14, 2),
    updatedAt: at(14, 6),
    cursor: { stepId: 'research', iteration: 1 },
    plan: {
      definitionId: 'write-plan',
      definitionScope: 'project',
      definitionVersion: 1,
      name: 'Write the plan',
      steps: STRIP_STEPS,
      loops: [],
      frozenAt: at(14, 2),
      oneShot: true,
      repoEffects: 'none',
    },
    ledger: [stripEntry('research', at(14, 2), undefined, cliRef('talk-research'))],
    ...over,
  }
}

/** The run stopped at `stepId` for `park`. */
export function stripParked(
  park: Partial<ProcessPark>,
  stepId = 'research',
  over: Partial<ProcessRun> = {},
): ProcessRun {
  return stripRun({
    status: 'parked',
    cursor: { stepId, iteration: 1 },
    park: {
      reason: 'step-waiting',
      stepId,
      message: 'The researcher is waiting.',
      parkedAt: at(14, 7),
      ...park,
    },
    ...over,
  })
}

/** An agent asking to open a page on a site. */
export function stripSiteAsk(host: string, actionId = 'ask-site'): ProcessWaitingAsk {
  return {
    kind: 'permission',
    agent: 'researcher',
    title: `The researcher needs network access to ${host}`,
    detail: 'To read the rent table.',
    request: { actionId, actionKind: 'network-unlock', host },
  }
}

const QUESTION: ProcessWaitingAsk = {
  kind: 'question',
  agent: 'researcher',
  title: 'The researcher has a question',
  detail: 'Will customers only take goods away, or sit down too?',
  request: {
    actionId: 'ask-seats',
    actionKind: 'question',
    args: {
      question: 'Will customers only take goods away, or sit down too?',
      options: [{ label: 'Takeaway only', recommended: true }, { label: 'Both' }],
    },
  },
}

const MODEL_FAILED: ProcessWaitingAsk = {
  kind: 'blocker',
  agent: 'researcher',
  title: 'The researcher could not go on',
  detail: 'OAuth token expired (401)',
  agentFailed: true,
  failureKind: 'auth-expired',
}

const WRITING_LEDGER = [
  RESEARCH_DONE,
  NUMBERS_DONE,
  CHECK_DONE,
  stripEntry('write', at(14, 31), undefined, cliRef('talk-write')),
]

/** The run at each moment the strip is drawn in. */
export function stripRunAt(moment: StripMoment): ProcessRun {
  switch (moment) {
    case 'researching':
      return stripRun()
    case 'writing':
      return stripRun({
        cursor: { stepId: 'write', iteration: 1 },
        ledger: WRITING_LEDGER,
        updatedAt: at(14, 36),
      })
    case 'needs-you':
      return stripParked({ ask: stripSiteAsk('example.org') })
    case 'several': {
      const [first, second] = [
        stripSiteAsk('example.org', 'ask-1'),
        stripSiteAsk('rents.example.com', 'ask-2'),
      ]
      return stripParked({
        ask: {
          kind: 'permission',
          agent: 'researcher',
          title: 'The researcher needs 2 approvals',
          detail: '',
          items: [first, second].map((ask) => ({
            title: ask.title,
            detail: ask.detail,
            request: ask.request!,
          })),
        },
      })
    }
    case 'question':
      return stripParked({ ask: QUESTION })
    case 'gate':
      return stripParked({ reason: 'gate' }, 'check', {
        ledger: [RESEARCH_DONE, NUMBERS_DONE, stripEntry('check', at(14, 14))],
      })
    case 'open-only':
      return stripParked({
        ask: {
          kind: 'permission',
          agent: 'researcher',
          title: 'The researcher needs your approval to use runCommand',
          detail: 'It called runCommand and is waiting for your decision.',
          request: { actionId: 'ask-run', actionKind: 'tool', toolName: 'runCommand' },
        },
      })
    case 'waiting':
      return stripParked({ reason: 'waiting-on-work' })
    case 'failed':
      return stripParked({ ask: MODEL_FAILED }, 'write', {
        ledger: [
          RESEARCH_DONE,
          NUMBERS_DONE,
          CHECK_DONE,
          stripEntry('write', at(14, 31), at(14, 37), {
            outcome: 'waiting',
            ask: MODEL_FAILED,
            ...cliRef('talk-write'),
          }),
        ],
      })
    case 'stopped':
      return stripRun({
        status: 'cancelled',
        cursor: { stepId: 'write', iteration: 1 },
        ledger: WRITING_LEDGER,
        endedAt: at(14, 37),
      })
    case 'finished':
      return stripRun({
        status: 'succeeded',
        cursor: undefined,
        ledger: [
          RESEARCH_DONE,
          NUMBERS_DONE,
          CHECK_DONE,
          stripEntry('write', at(14, 31), at(14, 41), cliRef('talk-write')),
          stripEntry('challenge', at(14, 41), at(14, 46), {
            summary: 'Checked every figure and noted three risks',
          }),
        ],
        endedAt: at(14, 46),
        updatedAt: at(14, 46),
      })
  }
}

const said = (when: number, text: string): CliRunTranscriptEntry => ({
  at: when,
  kind: 'assistant',
  payload: { message: { content: [{ type: 'text', text }] } },
})

const called = (
  when: number,
  id: string,
  name: string,
  input: Record<string, unknown>,
): CliRunTranscriptEntry => ({
  at: when,
  kind: 'tool-call',
  payload: { message: { content: [{ type: 'tool_use', id, name, input }] } },
})

/** What the agents of the made-up run said and did, by session. */
export const STRIP_TRANSCRIPTS: Readonly<Record<string, CliRunTranscriptEntry[]>> = {
  'talk-research': [
    said(at(14, 3), 'Wrote 8 questions for you.\n\nSaved to `data/questions.json`.'),
    called(at(14, 4), 't1', 'mcp__thefactory__webSearch', { query: 'shop rents in the area' }),
    called(at(14, 4) + 1, 't2', 'mcp__thefactory__webReadURLs', {
      urls: ['https://www.example.com/rents?page=2'],
    }),
    said(at(14, 5), '**Found:** small units rent for 85 to 120 a square metre'),
    called(at(14, 5) + 1, 't3', 'Bash', { command: 'cat data/plan.json | head -5' }),
    said(at(14, 6), 'Found: three other bakeries within ten minutes’ walk'),
    said(at(14, 6) + 1, 'Calling writeProjectData with the findings_v2 payload'),
  ],
  'talk-write': [
    said(at(14, 33), 'Wrote: The business in short'),
    said(at(14, 34), 'Wrote: Market'),
    said(at(14, 35), 'Wrote: Competition'),
    said(at(14, 36), 'Writing: How it will sell'),
  ],
}
