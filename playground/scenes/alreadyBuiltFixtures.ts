import { PROCESS_ALREADY_BUILT_TEXT } from 'thefactory-tools/constants'
import type {
  ProcessManagerAlreadyBuiltFinding,
  ProcessPlan,
  ProcessRun,
} from 'thefactory-tools/types'
import { processRunParkChoices } from 'thefactory-tools/utils'
import {
  processAnswerNoteReach,
  processParkAnswersView,
  stopFindingOfManager,
  type ParkAnswersView,
  type ProcessManagerEscalationView,
} from 'thefactory-ui/headless'

/** The feature #37.1 the manager's check found built before it started. */
export const ALREADY_BUILT_FEATURE = '#37.1'

const DROP = `Drop ${ALREADY_BUILT_FEATURE} and go on`

const STORY_PLAN: ProcessPlan = {
  definitionId: 'story-default',
  definitionScope: 'global',
  definitionVersion: 1,
  name: 'Story',
  frozenAt: 0,
  steps: [
    {
      id: 'features:98f3d22d',
      name: 'One large-file storage interface, local disk first',
      kind: 'process',
      processId: 'feature-default',
      subject: {
        kind: 'feature',
        id: '98f3d22d',
        title: 'One large-file storage interface, local disk first',
      },
    },
    { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
  ],
  loops: [],
}

/** What the check found on main before #37.1 started: the commit, the class, the doc, each opening on what it points at. */
export const FEATURE_START_FOUND: ProcessManagerAlreadyBuiltFinding = {
  kind: 'already-built',
  evidence: [
    {
      kind: 'commit',
      ref: '9c1e2a4b5d6e7f8091a2b3c4d5e6f708192a3b4c',
      label: 'main @ 9c1e2a4',
      lines: ['Large file store: chunked storage interface', '2026-12-20'],
    },
    {
      kind: 'file',
      ref: 'src/storage/LargeFileStore.ts:20',
      label: 'src/storage/LargeFileStore.ts',
      lines: [
        '20  export class LargeFileStore implements ChunkStore',
        'Found by code search for “LargeFileStore”',
      ],
    },
    {
      kind: 'file',
      ref: 'docs/STORAGE.md:4',
      label: 'docs/STORAGE.md',
      lines: [
        '4  Large files are stored in chunks behind ChunkStore.',
        'Found by code search for “ChunkStore”',
      ],
    },
  ],
  dropSuggestion: DROP,
  featureId: '98f3d22d',
  checked: { ref: 'main', sha: '9c1e2a4b5d6e7f8091a2b3c4d5e6f708192a3b4c', at: 4 },
  at: 5,
}

/** The story run, stopped before #37.1 starts. */
export const FEATURE_START_RUN: ProcessRun = {
  id: 'ce191781',
  projectId: 'thefactory-tools',
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  storyId: 'b8b0d1c4',
  title: 'Online storage for large project files',
  status: 'parked',
  loopCounts: {},
  startedAt: 0,
  updatedAt: 5,
  input: {},
  plan: STORY_PLAN,
  ledger: [],
  park: {
    reason: 'already-built',
    stepId: 'features:98f3d22d',
    message: PROCESS_ALREADY_BUILT_TEXT.park('One large-file storage interface, local disk first'),
    parkedAt: 5,
    alreadyBuilt: FEATURE_START_FOUND,
  },
}

/** The manager's card on that stop: dropping the feature its pick, building it anyway the other. */
export const FEATURE_START_MANAGER: ProcessManagerEscalationView = {
  reason: 'Its check found the feature already built',
  line: DROP,
  handedOn: 'Handed to you just now',
  what: [],
  found:
    'Already built on main since 9c1e2a4: the chunked storage interface, with its class and doc.',
  tried: [],
  recommendation: DROP,
  recommendedChoice: 'resolved',
  runId: 'ce191781',
  parkedAt: 5,
  answers: [
    { choice: 'resolved', label: DROP },
    { choice: 'continue', label: PROCESS_ALREADY_BUILT_TEXT.keep },
  ],
}

/** What the card leads with: the manager's finding, its evidence as chips. */
export const featureStartFinding = () => stopFindingOfManager(FEATURE_START_FOUND)

/** The stop's answers as the card lays them out. */
export function featureStartAnswers(): ParkAnswersView {
  return processParkAnswersView(
    processRunParkChoices(FEATURE_START_RUN),
    FEATURE_START_MANAGER,
    {},
    processAnswerNoteReach(FEATURE_START_RUN),
  )
}

/** Each state the S10 scene shows, by its id. */
export const ALREADY_BUILT_STATES = [
  'plan-gate',
  'callout-open',
  'keep-picked',
  'feature-start',
  'feature-start-callout',
] as const

export type AlreadyBuiltState = (typeof ALREADY_BUILT_STATES)[number]

/** The chip each callout state presses open. */
export const ALREADY_BUILT_CALLOUT_CHIP = {
  plan: 'dev @ 4f2a1c0',
  start: 'src/storage/LargeFileStore.ts',
} as const
