import type { AcceptanceOutsideLine, ReportSections } from 'thefactory-tools/types'
import type { SignoffReportInput } from 'thefactory-ui/headless'
import type { Story } from '../../src/headless/api/generated/types.gen'
import type { FixtureRoutes } from './onFixtures'

import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import { FAKE_STAMP } from '../../src/fakeBackend/fixtures/stamps'
import { FAKE_STORIES_BY_PROJECT, STORY } from '../../src/fakeBackend/fixtures/stories'

/** The project the run and the feature belong to. */
export const PROOF_SCOPE_PROJECT_ID = FAKE_PROJECT_ID

export const PROOF_SCOPE_STORY = STORY

/** The project the pointer leads to. */
const ADOPTING_PROJECT_ID = 'thefactory-overseer-web'

/** The app's story that proves its part: the pointer's chip names it. */
const ADOPTING_STORY: Story = {
  id: '7c41e2b8-1f0a-4d6e-9b3c-2a5f8e0d1c47',
  title: 'Show replies in the chat list',
  description: 'The chat list shows a message’s replies under it.',
  status: 'pending',
  features: [],
  ...FAKE_STAMP,
}

/** Each project's stories and their order, so the chips resolve — the pointer's in Overseer Web. */
export const PROOF_SCOPE_ROUTES: FixtureRoutes = {
  '/api/v1/projects/{projectId}/stories': ({ projectId }) =>
    projectId === ADOPTING_PROJECT_ID
      ? [ADOPTING_STORY]
      : (FAKE_STORIES_BY_PROJECT[projectId ?? ''] ?? []),
  '/api/v1/projects/{projectId}/stories/order': ({ projectId }) =>
    projectId === ADOPTING_PROJECT_ID ? [ADOPTING_STORY.id] : [STORY.id],
}

/** The story as the project in view writes it. */
export const PROOF_SCOPE_STORY_REF = STORY.id

const ADOPTION = `Showing replies in the chat list is \`#${ADOPTING_PROJECT_ID}/${ADOPTING_STORY.id}\`.`

/** A report with its own proof, a pointer to an app's story, and one decision of its own. */
export const PROOF_SCOPE_SECTIONS: ReportSections = {
  outcome: { headline: 'An agent can reply in a message’s thread.' },
  howProven: [
    { text: '41 unit tests passed.', status: 'proven', source: 'tests' },
    { text: 'Build, types and format passed.', status: 'proven', source: 'checks' },
    { text: 'Code review approved.', status: 'proven', source: 'code-review' },
    { text: ADOPTION, status: 'pointer', source: 'other' },
  ],
  decisions: ['A reply keeps the sender of the message it answers.'],
  needsYou: [ADOPTION, 'Decide whether a reply to a closed chat should reopen it.'],
}

export const PROOF_SCOPE_REPORT: SignoffReportInput = {
  report: { ref: { reportSections: PROOF_SCOPE_SECTIONS } },
  featureCount: 1,
  criteriaCount: 4,
  criteriaMet: { met: 2, total: 2 },
  featuresDelivered: { done: 1, total: 1 },
  took: { duration: '38m', cost: '$1.12' },
  tabs: ['tests', 'build', 'code-review'],
}

export const PROOF_SCOPE_ACCEPTANCE = [
  '- A reply is sent to the thread of the message it answers',
  '- Replies keep their order',
  '- The backend stores each reply with its thread',
  '- Overseer Web shows the thread in the chat list',
].join('\n')

/** What the story tools marked: two points other projects own. */
export const PROOF_SCOPE_OUTSIDE: AcceptanceOutsideLine[] = [
  { line: 'The backend stores each reply with its thread', owner: 'thefactory-backend' },
  { line: 'Overseer Web shows the thread in the chat list', owner: 'thefactory-overseer-web' },
]

const REPLY = STORY.features[1]

export const PROOF_SCOPE_FEATURES = [
  {
    id: REPLY.id,
    title: REPLY.title,
    acceptance: PROOF_SCOPE_ACCEPTANCE,
    acceptanceOutside: PROOF_SCOPE_OUTSIDE,
  },
]
