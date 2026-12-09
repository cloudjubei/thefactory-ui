/** A made-up story the chat's story list holds, and the calls that wrote it, in both stored shapes. */
export type FakeStatus = 'pending' | 'in_progress' | 'done'

export type FakeFeature = { id: string; title: string; description?: string; status: FakeStatus }

export type FakeStory = {
  id: string
  title: string
  description?: string
  status: FakeStatus
  features: FakeFeature[]
}

export type StoryWriteCall = {
  id: string
  title: string
  description: string
  name: string
  args: Record<string, unknown>
  result: unknown
  /** The chat's story list does not hold the story the call wrote. */
  unknown?: boolean
  /** How the call ended, when it did not go through; it went through when left out. */
  resultType?: 'not_allowed' | 'aborted'
  /** The host draws no feature card of its own, as in a group or Overseer chat. */
  noHostCard?: boolean
}

export const FAKE_STORY: FakeStory = {
  id: 'st-sign-in',
  title: 'Sign in with a passkey',
  description: 'People sign in with a passkey on web and phone; a password stays as the fallback.',
  status: 'in_progress',
  features: [
    {
      id: 'ft-register',
      title: 'Register a passkey',
      description: 'Settings offers "Add a passkey" once signed in.',
      status: 'done',
    },
    {
      id: 'ft-remember',
      title: 'Remember this device',
      description: 'A trusted device skips the second step for 30 days.',
      status: 'in_progress',
    },
    {
      id: 'ft-recover',
      title: 'Recover a lost passkey',
      description: 'A recovery code signs in once and asks for a new passkey.',
      status: 'pending',
    },
  ],
}

const STORY_ITEM = { id: FAKE_STORY.id, title: FAKE_STORY.title, status: FAKE_STORY.status }

const itemOf = (feature: FakeFeature) => ({
  id: feature.id,
  title: feature.title,
  status: feature.status,
})

const answer = (done: string, feature?: FakeFeature) => ({
  done,
  storyId: FAKE_STORY.id,
  story: STORY_ITEM,
  ...(feature ? { feature: itemOf(feature) } : {}),
  more: 'getStory or getFeature reads the rest.',
})

const [REGISTER, REMEMBER, RECOVER] = FAKE_STORY.features

const NEW_STORY_INPUT = {
  title: FAKE_STORY.title,
  description: FAKE_STORY.description,
  status: 'pending',
}

const UPDATE_STORY_ARGS = {
  storyId: FAKE_STORY.id,
  patch: { description: FAKE_STORY.description },
}

const UPDATE_FEATURE_ARGS = {
  storyId: FAKE_STORY.id,
  featureId: REMEMBER.id,
  patch: { description: REMEMBER.description },
}

const REORDER_ARGS = { storyId: FAKE_STORY.id, payload: { fromIndex: 2, toIndex: 1 } }

const REORDERED: FakeStory = { ...FAKE_STORY, features: [REGISTER, RECOVER, REMEMBER] }

/**
 * Each story write the chat shows a card for: the short answer writes give now, the whole story
 * older chats stored, and the short answer for a story the chat's list does not hold.
 */
export const STORY_WRITE_CALLS: StoryWriteCall[] = [
  {
    id: 'add-story-answer',
    title: 'addStory · short answer',
    description: 'The story card, read from the story list by the id the answer names.',
    name: 'addStory',
    args: { input: NEW_STORY_INPUT },
    result: answer(`addStory went through on story ${FAKE_STORY.id}.`),
  },
  {
    id: 'add-story-whole',
    title: 'addStory · whole story (older chat)',
    description: 'The story card, from the whole story an older chat stored.',
    name: 'addStory',
    args: { input: NEW_STORY_INPUT },
    result: FAKE_STORY,
    unknown: true,
  },
  {
    id: 'add-feature-answer',
    title: 'addFeature · short answer',
    description: 'The new feature card, found in the story list by the id the answer names.',
    name: 'addFeature',
    args: { storyId: FAKE_STORY.id, featureInput: { title: RECOVER.title } },
    result: answer(
      `addFeature went through on feature ${RECOVER.id} of story ${FAKE_STORY.id}.`,
      RECOVER,
    ),
  },
  {
    id: 'add-feature-unknown',
    title: 'addFeature · story not in the list',
    description: 'A plain feature card, from the id, title and status the answer gives.',
    name: 'addFeature',
    args: { storyId: FAKE_STORY.id, featureInput: { title: RECOVER.title } },
    result: answer(
      `addFeature went through on feature ${RECOVER.id} of story ${FAKE_STORY.id}.`,
      RECOVER,
    ),
    unknown: true,
  },
  {
    id: 'add-feature-whole',
    title: 'addFeature · whole story (older chat)',
    description:
      "A plain feature card: the last feature of the older chat's whole story, when the list does not hold it.",
    name: 'addFeature',
    args: { storyId: FAKE_STORY.id, featureInput: { title: RECOVER.title } },
    result: FAKE_STORY,
    unknown: true,
  },
  {
    id: 'update-story-answer',
    title: 'updateStory · short answer',
    description: 'The story card, from the story list with the patch applied.',
    name: 'updateStory',
    args: UPDATE_STORY_ARGS,
    result: answer(`updateStory went through on story ${FAKE_STORY.id}.`),
  },
  {
    id: 'update-story-whole',
    title: 'updateStory · whole story (older chat)',
    description: 'The story card, from the whole story an older chat stored.',
    name: 'updateStory',
    args: UPDATE_STORY_ARGS,
    result: FAKE_STORY,
    unknown: true,
  },
  {
    id: 'update-story-unknown',
    title: 'updateStory · story not in the list',
    description: 'The story card, from the id, title and status the answer gives.',
    name: 'updateStory',
    args: UPDATE_STORY_ARGS,
    result: answer(`updateStory went through on story ${FAKE_STORY.id}.`),
    unknown: true,
  },
  {
    id: 'update-feature-answer',
    title: 'updateFeature · short answer',
    description: 'The feature card, from the story list with the patch applied.',
    name: 'updateFeature',
    args: UPDATE_FEATURE_ARGS,
    result: answer(
      `updateFeature went through on feature ${REMEMBER.id} of story ${FAKE_STORY.id}.`,
      REMEMBER,
    ),
  },
  {
    id: 'update-feature-whole',
    title: 'updateFeature · whole story (older chat)',
    description:
      'A plain feature card, from the whole story an older chat stored, when the list does not hold it.',
    name: 'updateFeature',
    args: UPDATE_FEATURE_ARGS,
    result: FAKE_STORY,
    unknown: true,
  },
  {
    id: 'update-feature-unknown',
    title: 'updateFeature · story not in the list',
    description: 'A plain feature card, from the id, title and status the answer gives.',
    name: 'updateFeature',
    args: UPDATE_FEATURE_ARGS,
    result: answer(
      `updateFeature went through on feature ${REMEMBER.id} of story ${FAKE_STORY.id}.`,
      REMEMBER,
    ),
    unknown: true,
  },
  {
    id: 'update-feature-denied',
    title: 'updateFeature · not allowed',
    description:
      'A write that did not go through draws no feature card, even when the host has none of its own.',
    name: 'updateFeature',
    args: { storyId: FAKE_STORY.id, featureId: REMEMBER.id, patch: { status: 'done' } },
    result: 'The person did not allow this call.',
    resultType: 'not_allowed',
    noHostCard: true,
  },
  {
    id: 'reorder-feature-answer',
    title: 'reorderFeature · short answer',
    description: 'The new order, read from the story list; the moved feature is marked.',
    name: 'reorderFeature',
    args: REORDER_ARGS,
    result: answer(`reorderFeature went through on story ${FAKE_STORY.id}.`),
  },
  {
    id: 'reorder-feature-whole',
    title: 'reorderFeature · whole story (older chat)',
    description: "The new order, from the older chat's whole story; the moved feature is marked.",
    name: 'reorderFeature',
    args: REORDER_ARGS,
    result: REORDERED,
    unknown: true,
  },
]

/** The story as the list holds it once the write went through: a reorder holds the new order. */
export function storyListOf(call: StoryWriteCall): FakeStory | undefined {
  if (call.unknown) return undefined
  return call.name === 'reorderFeature' ? REORDERED : FAKE_STORY
}

/** The feature as the story list holds it, which is all the hosts draw a feature card from. */
export function listedFeature(
  call: StoryWriteCall,
  storyId: string,
  featureId: string,
): FakeFeature | undefined {
  const listed = storyListOf(call)
  return listed?.id === storyId ? listed.features.find((f) => f.id === featureId) : undefined
}

type ReadRangeQuery = { path: string; startLine?: number; endLine?: number }

const READ_RANGES_QUERIES: ReadRangeQuery[] = [
  { path: 'src/auth/passkey.ts', startLine: 40, endLine: 90 },
  { path: 'src/auth/session.ts', startLine: 120 },
  { path: 'src/auth/recovery.ts', endLine: 30 },
  { path: 'README.md' },
]

const READ_CHARS = [1820, 640, 910, 2300]

export const READ_RANGES_ARGS = { queries: READ_RANGES_QUERIES }

/** What readFileRanges answers: one entry per query, in the queries' order. */
export const READ_RANGES_RESULT = READ_RANGES_QUERIES.map((query, idx) => ({
  ...query,
  content: 'x'.repeat(READ_CHARS[idx] ?? 0),
}))

export function storyBulletOf(storyId: string): {
  kind: 'story'
  display: string
  storyId: string
  story: { id: string; title: string; status: FakeStatus }
} {
  return {
    kind: 'story',
    display: '#12',
    storyId,
    story: { id: storyId, title: FAKE_STORY.title, status: FAKE_STORY.status },
  }
}
