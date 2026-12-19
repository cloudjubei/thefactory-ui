import type { ProcessParkChoice } from 'thefactory-tools/types'
import {
  signOffApproveHolds,
  signOffBaseStandingRow,
  type ParkAnswerHolds,
  type ProcessManagerEscalationView,
  type ProcessSignOffBaseRow,
  type SignOffBaseStandingSource,
  type StopFindingView,
} from 'thefactory-ui/headless'

/** Fixed sample data for a story sign-off whose branch conflicts with dev, as the run shows it. */

const RUN_ID = 'b2dd6473-8c1e-4c5e-9b1a-6f2a7d0e1c55'

export const SIGN_OFF_ACTIONS_CONFLICTS: SignOffBaseStandingSource = {
  baseStanding: { state: 'conflicts', baseRef: 'dev', files: ['src/index.test.ts'], readAt: 1 },
  baseStandingView: {
    state: 'conflicts',
    badge: 'Conflicts with dev',
    text: 'Bringing dev in conflicts in src/index.test.ts.',
    approveWarning: 'Approving will stop on the conflicts with dev. Resolve them first.',
    resolve: {
      label: 'Resolve conflicts',
      detail:
        'An agent brings the base in on the branch under review and resolves the conflicts, the checks run again, and the work comes back to this sign-off. Nothing is merged.',
    },
    proof: {
      sha: '9d9733f',
      text: 'Proven on 9d9733f',
      stale: 'Proof older than dev: dev is at 3da1d59 now.',
    },
  },
}

export const SIGN_OFF_ACTIONS_CLEAN: SignOffBaseStandingSource = {
  baseStanding: { state: 'clean', baseRef: 'dev', readAt: 2 },
  baseStandingView: {
    state: 'clean',
    badge: 'Up to date',
    text: 'Has everything on dev and merges cleanly.',
    proof: { sha: '3da1d59', text: 'Proven on 3da1d59' },
  },
}

const APPROVE: ProcessParkChoice = {
  choice: 'approve',
  label: 'Approve',
  detail: 'Bring the work into dev.',
  primary: true,
}
const BRING_IN_DEV: ProcessParkChoice = {
  choice: 'update-base',
  label: 'Bring in dev and re-check',
  detail:
    '8 new commits on dev. An agent resolves the conflict in src/index.test.ts, the full story checks run again, and you sign off again before anything is merged.',
}
const REQUEST_CHANGES: ProcessParkChoice = {
  choice: 'request-changes',
  label: 'Request changes',
  detail: 'Send the work back with a note for the fix.',
}
const REJECT: ProcessParkChoice = {
  choice: 'reject',
  label: 'Reject',
  detail: 'Close the run without bringing the work in.',
}

/** The sign-off's choices while dev has moved on: bringing it in offered beside Approve. */
export const SIGN_OFF_ACTIONS_CHOICES: readonly ProcessParkChoice[] = [
  APPROVE,
  BRING_IN_DEV,
  REQUEST_CHANGES,
  REJECT,
]

/** The sign-off's choices once dev is in: nothing left to bring in. */
export const SIGN_OFF_ACTIONS_CLEAN_CHOICES: readonly ProcessParkChoice[] = [
  APPROVE,
  REQUEST_CHANGES,
  REJECT,
]

/** The manager handed the sign-off over once its questions were used up, with bringing dev in as its pick. */
export const SIGN_OFF_ACTIONS_MANAGER: ProcessManagerEscalationView = {
  parkedAt: 1,
  reason: 'The manager used its budget for this run',
  line: 'Handed to you: its 5 questions are used up.',
  handedOn: 'Handed to you 48 minutes ago',
  what: [],
  found: 'The branch conflicts with dev in src/index.test.ts, and the proof is older than dev.',
  tried: [],
  recommendation: 'Answer this stop yourself, or raise the manager’s limits for runs like it.',
  recommendedChoice: 'update-base',
  runId: RUN_ID,
  answers: [{ choice: 'update-base', label: 'Bring in dev and re-check' }],
}

/** The Asks line: it carries a ready answer and others, which the "Needs you" card leaves out. */
export const SIGN_OFF_ACTIONS_FINDING: StopFindingView = {
  kind: 'ask',
  source: 'manager',
  lead: 'Asks',
  line: 'Waiting for your decision at Sign-off.',
  detail:
    'The branch under review conflicts with dev in src/index.test.ts. Approving now would stop on the conflict; bringing dev in resolves it and re-checks the story.',
  readyAnswer: 'Bring in dev and re-check',
  options: ['Approve', 'Request changes'],
  evidence: [],
}

/** The run's base rows, as its delivery reads them. */
export function signOffActionsBaseRows(source: SignOffBaseStandingSource): ProcessSignOffBaseRow[] {
  const base = signOffBaseStandingRow(source, 'dev', false)
  return base
    ? [{ runId: RUN_ID, projectId: 'thefactory-video', name: 'thefactory-video', base }]
    : []
}

/** The answers held while the base stands as `source` says. */
export function signOffActionsHolds(source: SignOffBaseStandingSource): ParkAnswerHolds {
  return signOffApproveHolds([{ source, repoBaseRef: 'dev' }])
}

/** The scene's states, each a base standing, its choices and the manager's hand-over or none. */
export const SIGN_OFF_ACTIONS_STATES = {
  'conflicts-manager': {
    source: SIGN_OFF_ACTIONS_CONFLICTS,
    choices: SIGN_OFF_ACTIONS_CHOICES,
    manager: SIGN_OFF_ACTIONS_MANAGER,
  },
  'conflicts-plain': {
    source: SIGN_OFF_ACTIONS_CONFLICTS,
    choices: SIGN_OFF_ACTIONS_CHOICES,
    manager: undefined,
  },
  'conflicts-no-bring-in': {
    source: SIGN_OFF_ACTIONS_CONFLICTS,
    choices: SIGN_OFF_ACTIONS_CLEAN_CHOICES,
    manager: undefined,
  },
  'dev-brought-in': {
    source: SIGN_OFF_ACTIONS_CLEAN,
    choices: SIGN_OFF_ACTIONS_CLEAN_CHOICES,
    manager: undefined,
  },
} as const

export type SignOffActionsStateId = keyof typeof SIGN_OFF_ACTIONS_STATES
