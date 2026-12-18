import type { Feature, FeatureFinding, Story } from '../../src/headless/api/generated/types.gen'
import type { SignoffReportInput } from 'thefactory-ui/headless'
import type { FixtureRoutes } from './onFixtures'

import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { FAKE_STAMP } from '../../src/fakeBackend/fixtures/stamps'

export const SIGNOFF_READING_PROJECT_ID = FAKE_PROJECT_ID

const STORY_ID = '5b0c2e7d-8a41-4f3e-9c6d-1e2f3a4b5c6d'

const feature = (id: string, title: string, over: Partial<Feature> = {}): Feature => ({
  id,
  status: 'reviewable',
  title,
  description: '',
  context: [],
  ...FAKE_STAMP,
  ...over,
})

const finding = (title: string, file: string): FeatureFinding => ({
  severity: 'minor',
  title,
  text: title,
  file,
  headSha: 'a1b2c3d',
  step: 'code-review',
  reviewRunId: 'review-run',
})

const followUp = (
  id: string,
  title: string,
  status: Feature['status'],
  findings: FeatureFinding[],
  description = 'Kept by a passing review as follow-ups about this change.',
): Feature =>
  feature(id, title, {
    status,
    followUp: 'code-review',
    description,
    findings,
    acceptance:
      'Each finding listed is fixed, or declined with the reason written on this feature.',
  })

/** The two features the story asked for. */
export const SIGNOFF_READING_ASKED: Feature[] = [
  feature('a1c4e7f0-1111-4a2b-8c3d-000000000001', 'The tools use the published video package', {
    acceptance:
      '- package.json depends on the published package and no local link\n- compile-check, lint and the unit suite pass',
  }),
  feature(
    'b2d5f8a1-2222-4b3c-9d4e-000000000002',
    'The video work that waits on the package moves into it',
    {
      acceptance: '- The waiting feature is closed as moved, its pointer naming the new one',
    },
  ),
]

/** The follow-ups a passing code review filed onto the story. */
export const SIGNOFF_READING_FOLLOW_UPS: Feature[] = [
  followUp(
    'c3e6a9b2-3333-4c4d-8e5f-000000000003',
    'Code review follow-ups: scripts/video-text-engines.mjs',
    'deferred',
    [finding('Existing raw benchmark spawns', 'scripts/video-text-engines.mjs')],
  ),
  followUp(
    'd4f7b0c3-4444-4d5e-9f6a-000000000004',
    'Code quality follow-ups: src/fullAutoReplay/01-plan-gate.json',
    'deferred',
    [finding('Unrelated fixture formatting', 'src/fullAutoReplay/01-plan-gate.json')],
  ),
  followUp(
    'e5a8c1d4-5555-4e6f-8a7b-000000000005',
    'Code review follow-ups declined: src/index.test.ts',
    'done',
    [],
    'Pure assertions only run in the live tier',
  ),
  followUp(
    'f6b9d2e5-6666-4f7a-9b8c-000000000006',
    'Code review follow-ups declined: docs/FILE_ORGANISATION.md',
    'deferred',
    [finding('Docs name the old folder', 'docs/FILE_ORGANISATION.md')],
  ),
]

export const SIGNOFF_READING_STORY: Story = {
  id: STORY_ID,
  title: 'thefactory-video: video in its own package',
  description:
    'Move the video code out of the tools into a package of its own, published on npm. Its benchmark, its ffmpeg and whisper dependencies and its slow integration tests then live with the video code only.',
  status: 'in_progress',
  features: [...SIGNOFF_READING_ASKED, ...SIGNOFF_READING_FOLLOW_UPS],
  ...FAKE_STAMP,
}

export const SIGNOFF_READING_STORY_REF = STORY_ID

export const SIGNOFF_READING_ROUTES: FixtureRoutes = {
  '/api/v1/projects/{projectId}/stories': () => [SIGNOFF_READING_STORY],
  '/api/v1/projects/{projectId}/stories/order': () => [STORY_ID],
}

/** The story card's rows as the sign-off has them: each feature by its run's start, each fix pass by its own. */
export const SIGNOFF_READING_FEATURE_ROWS = [
  {
    id: 'a1c4e7f0-1111-4a2b-8c3d-000000000001',
    startedAt: 1_000,
    status: { tone: 'review' as const, label: 'Accepted unchecked' },
    facts: { durationLabel: '6h 57m', costLabel: '$6.54' },
    line: '0 of 1 criteria met',
  },
  {
    id: 'b2d5f8a1-2222-4b3c-9d4e-000000000002',
    startedAt: 3_000,
    status: { tone: 'review' as const, label: 'Not verified' },
    facts: { durationLabel: undefined, costLabel: undefined },
    line: '1 acceptance criterion',
  },
]

export const SIGNOFF_READING_FIX_ROWS = [
  {
    key: 'fix:pass-1',
    label: 'Fix · pass 1',
    startedAt: 2_000,
    findings: ['Dependency test pins the next bump', 'Pure assertions only run in the live tier'],
    sentBy: 'code-review' as const,
    status: { tone: 'done' as const, label: 'Verify passed' },
    facts: { durationLabel: '31m 34s', costLabel: '$1.20' },
  },
  {
    key: 'fix:pass-2',
    label: 'Fix · pass 2',
    startedAt: 4_000,
    findings: ['OCR comparison requires a sibling checkout'],
    sentBy: 'code-review' as const,
    status: { tone: 'done' as const, label: 'Verify passed' },
    facts: { durationLabel: '29m 01s', costLabel: '$0.98' },
  },
]

/** The Report the evidence card opens once it is picked: the story's two features only. */
export const SIGNOFF_READING_REPORT: SignoffReportInput = {
  report: {
    ref: {
      reportSections: {
        outcome: { headline: 'The tools use the published video package.' },
        howProven: [
          { text: 'The unit suite passed.', status: 'proven', source: 'tests' },
          { text: 'Build, types and format passed.', status: 'proven', source: 'checks' },
          { text: 'Code review approved.', status: 'proven', source: 'code-review' },
        ],
        decisions: ['Use the package’s ^0.1.2 release, locked to npm.'],
        needsYou: [],
      },
    },
  },
  featureCount: 2,
  criteriaCount: 3,
  criteriaMet: { met: 1, total: 2 },
  featuresDelivered: { done: 1, total: 2 },
  took: { duration: '8h 28m', cost: '$12.11' },
  tabs: ['report', 'tests', 'build', 'code-review'],
}
