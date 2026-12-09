import type { ProcessRun } from 'thefactory-tools/types'
import { fakeVariantRun } from './variantRun'
import {
  FAKE_REPO_UNCHANGED_BASE_SHA,
  FAKE_REPO_UNCHANGED_RUN_IDS,
} from './repoUnchangedRunConstants'

/**
 * A run of variants whose sign-off changes nothing in the repo: of a process
 * that changes no repo (no work branch) at its sign-off, being approved or
 * approved; or one whose work branch committed nothing, at its sign-off,
 * being approved, approved, or approved before the run recorded that — when it
 * was read as already on its base since the commit its branch was cut from.
 */
export type FakeRepoUnchangedState = keyof typeof FAKE_REPO_UNCHANGED_RUN_IDS

const APPROVED_AT = 4

const BRANCH = {
  name: 'factory/sign-up-trial',
  baseSha: FAKE_REPO_UNCHANGED_BASE_SHA,
  baseRef: 'main',
}

const CLEANUP = { id: 'cleanup', name: 'Clean up', kind: 'cleanup' }

/** The run for a state, its sign-off answered or not. */
export function fakeRepoUnchangedRun(state: FakeRepoUnchangedState): ProcessRun {
  const atGate = fakeVariantRun('done')
  const repoFree = state.startsWith('repo-free')
  const approved = state.endsWith('approved') || state === 'committed-nothing-old'
  const { workBranch: _branch, park, ...rest } = atGate
  const run: ProcessRun = {
    ...rest,
    id: FAKE_REPO_UNCHANGED_RUN_IDS[state],
    ...(repoFree ? {} : { workBranch: BRANCH }),
    plan: {
      ...atGate.plan,
      ...(repoFree ? { repoEffects: 'none' as const } : {}),
      steps: repoFree ? atGate.plan.steps : [...atGate.plan.steps, CLEANUP],
    } as ProcessRun['plan'],
  }
  if (!approved) return { ...run, ...(park ? { park } : {}) }
  return {
    ...run,
    status: 'succeeded',
    endedAt: APPROVED_AT + 1,
    ledger: [
      ...run.ledger.map((entry) =>
        entry.stepId === 'sign-off'
          ? {
              ...entry,
              status: 'done' as const,
              outcome: 'passed' as const,
              endedAt: APPROVED_AT,
              override: approval(state),
            }
          : entry,
      ),
    ],
    ...(repoFree ? {} : { integration: integrationOf(state) }),
  }
}

function approval(
  state: FakeRepoUnchangedState,
): NonNullable<ProcessRun['ledger'][number]['override']> {
  const base = {
    choice: 'approve' as const,
    at: APPROVED_AT,
    decidedBy: 'person' as const,
    decidedVia: 'web' as const,
  }
  if (state === 'committed-nothing-old') return { ...base, integration: 'merge' }
  if (state === 'committed-nothing-approved') return { ...base, committedNothing: true }
  return base
}

function integrationOf(state: FakeRepoUnchangedState): NonNullable<ProcessRun['integration']> {
  if (state === 'committed-nothing-old') {
    return {
      status: 'already-landed',
      mode: 'merge',
      sha: FAKE_REPO_UNCHANGED_BASE_SHA,
      landedBy: {
        commit: FAKE_REPO_UNCHANGED_BASE_SHA,
        subject: 'Confirm saves before leaving a form',
      },
      at: APPROVED_AT,
    }
  }
  return { status: 'already-landed', committedNothing: true, at: APPROVED_AT }
}

/** What the sign-off of a state's run offers: nothing to merge where its branch committed nothing. */
export function fakeRepoUnchangedIntegrationOptions(state: FakeRepoUnchangedState) {
  return {
    title: 'Sign-up trial',
    commits: [],
    fastForward: true,
    identities: [],
    accounts: [],
    defaults: {},
    ...(state.startsWith('committed-nothing') ? { nothingToMerge: true as const } : {}),
  }
}
