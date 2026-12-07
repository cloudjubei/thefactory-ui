import type { PendingToolGrant } from 'thefactory-ui/headless'
import type { ListedNote } from '../../src/headless/utils/decisionNotesTypes'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { FixtureRoutes } from './onFixtures'

const noop = () => {}
const never = () => new Promise<void>(noop)

export const DECISION_LIVE_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a01'
export const DECISION_PNPM_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a02'
export const LIVE_EVERY_PR_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a03'
export const LIVE_NIGHTLY_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a04'
export const NPM_CI_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a05'
export const STAGING_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a06'
export const RELEASE_ID = '6b0f2a51-3c1d-4e7a-9a42-1d5e7c0b9a07'
export const SETUP_FILE = 'docs/SETUP.md'

type FakeNote = ListedNote & { value?: string }

const note = (
  id: string,
  label: string,
  rest: Partial<FakeNote> & { updatedAt: string },
): FakeNote => ({
  id,
  label,
  kind: 'note',
  access: 'open',
  author: 'user',
  createdAt: rest.updatedAt,
  ...rest,
})

const LIVE_DECISION = note(DECISION_LIVE_ID, 'Live tests run only when asked', {
  purpose: 'decision',
  supersedes: [LIVE_EVERY_PR_ID, LIVE_NIGHTLY_ID],
  value: 'They call real providers. Run them only when the launch offers them and you agree.',
  updatedAt: '2026-12-04T10:03:51Z',
})

const PNPM_DECISION = note(DECISION_PNPM_ID, 'Use pnpm, not npm', {
  author: 'agent',
  purpose: 'decision',
  supersedes: [SETUP_FILE],
  value: 'Install and run scripts with pnpm. npm ci rewrites the lockfile.',
  updatedAt: '2026-12-05T16:12:09Z',
})

const LIVE_EVERY_PR = note(LIVE_EVERY_PR_ID, 'Live tests run on every PR', {
  supersededBy: [DECISION_LIVE_ID],
  value: 'Run the live suite before every pull request.',
  updatedAt: '2026-09-14T15:22:10Z',
})

const LIVE_NIGHTLY = note(LIVE_NIGHTLY_ID, 'Live tests run nightly', {
  supersededBy: [DECISION_LIVE_ID],
  value: 'A nightly job runs the live suite against staging.',
  updatedAt: '2026-10-01T08:00:00Z',
})

const NPM_CI = note(NPM_CI_ID, 'Install with npm ci', {
  author: 'agent',
  value: 'Use npm ci in CI and locally for a clean install.',
  updatedAt: '2026-10-02T11:00:00Z',
})

const STAGING = note(STAGING_ID, 'Staging login', {
  kind: 'secret',
  access: 'ask',
  purpose: 'test-accounts',
  description: 'Account for the app under test',
  updatedAt: '2026-11-28T09:40:00Z',
})

const RELEASE = note(RELEASE_ID, 'Release checklist', {
  value: 'Bump the version, update the changelog, tag main.',
  updatedAt: '2026-11-20T14:15:30Z',
})

/** Which notes a list state holds, as the backend lists them: replaced ones flagged. */
export const DECISION_LISTS = {
  replacesTwo: [STAGING, RELEASE, LIVE_EVERY_PR, LIVE_DECISION, LIVE_NIGHTLY, NPM_CI],
  replacesFile: [PNPM_DECISION, RELEASE, STAGING],
  noDecisions: [STAGING, RELEASE, NPM_CI],
} as const satisfies Record<string, readonly FakeNote[]>

export type DecisionListCase = keyof typeof DECISION_LISTS

const valueOf = (notes: readonly FakeNote[], id: string | undefined) => ({
  value: notes.find((n) => n.id === id)?.value ?? '',
})

const summaries = (notes: readonly FakeNote[]) => notes.map(({ value: _value, ...rest }) => rest)

/** A project's and the group's notes, both answered with the same list. */
export function decisionNoteRoutes(notes: readonly FakeNote[]): FixtureRoutes {
  return {
    '/api/v1/projects/{projectId}/notes': () =>
      summaries(notes).map((n) => ({ ...n, projectId: FAKE_PROJECT_ID })),
    '/api/v1/projects/{projectId}/notes/{noteId}/reveal': ({ noteId }) => valueOf(notes, noteId),
    '/api/v1/groups/{groupId}/notes': () =>
      summaries(notes).map((n) => ({ ...n, groupId: FAKE_GROUP_ID })),
    '/api/v1/groups/{groupId}/notes/{noteId}/reveal': ({ noteId }) => valueOf(notes, noteId),
  }
}

/** The notes the form can point at: the ones the list cases hold. */
export const DECISION_FORM_ROUTES = decisionNoteRoutes([
  ...DECISION_LISTS.replacesTwo,
  PNPM_DECISION,
])

/** The decision the form edits: replacing two notes and a file. */
export const DECISION_FORM_NOTE: FakeNote = {
  ...LIVE_DECISION,
  supersedes: [LIVE_EVERY_PR_ID, LIVE_NIGHTLY_ID, SETUP_FILE],
}

/** The arguments of the agent's `proposeDecisionNote` call, in a group chat. */
export const PROPOSED_DECISION_ARGS = {
  groupId: FAKE_GROUP_ID,
  label: 'Use pnpm, not npm',
  value: 'Install and run scripts with pnpm. npm ci rewrites the lockfile.',
  supersedes: [NPM_CI_ID, RELEASE_ID, SETUP_FILE],
  reason: 'You corrected me twice today for running npm ci.',
}

/** The notes the proposal's card reads its replaced notes from. */
export const PROPOSED_DECISION_ROUTES = decisionNoteRoutes(DECISION_LISTS.noDecisions)

/** The ask a `proposeDecisionNote` call raises, decided on its row; deciding goes nowhere. */
export const PROPOSED_DECISION_GRANT: PendingToolGrant = {
  id: 'decision-ask',
  chatRunner: 'api',
  label: 'proposeDecisionNote',
  toolName: 'proposeDecisionNote',
  args: PROPOSED_DECISION_ARGS,
  detail: { tool: 'proposeDecisionNote', args: PROPOSED_DECISION_ARGS },
  alwaysAllowScopes: [],
  grantCovers: 'exact-call',
  inline: true,
  decide: never,
}

/** The tick the "one cleared" card state clears: the release checklist. */
export const CLEARED_TICK = 'Release checklist'
