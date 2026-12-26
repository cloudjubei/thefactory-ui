import type { ProcessGroupLeg, ProcessGroupPark, ProcessGroupRun } from 'thefactory-tools/types'
import { PARK_ANSWERS_COPY } from 'thefactory-ui/headless'

import type { SceneStep } from './onFixtures'

const NOW = Date.parse('2026-12-06T09:00:00Z')

const leg = (
  id: string,
  title: string,
  status: ProcessGroupLeg['status'],
  dependsOn: string[] = [],
): ProcessGroupLeg => ({
  id,
  projectId: id,
  storyId: `story-${id}`,
  title,
  dependsOn,
  status,
  ...(status === 'blocked' ? {} : { runId: `run-${id}` }),
})

const stopped = (
  park: Pick<ProcessGroupPark, 'reason' | 'message' | 'legId'>,
  legs: ProcessGroupLeg[],
): ProcessGroupRun => ({
  id: 'group-run-recipes',
  groupId: 'recipes',
  title: 'Save a recipe for later',
  status: 'parked',
  legs,
  park: { ...park, parkedAt: NOW - 5 * 60_000 },
  startedAt: NOW - 90 * 60_000,
  updatedAt: NOW,
})

const LEG_FAILED = stopped(
  {
    reason: 'leg-failed',
    legId: 'recipes-web',
    message: 'recipes-web stopped: “Implement” failed twice on the same test, so its run ended.',
  },
  [
    leg('recipes-api', 'Keep saved recipes', 'integrated'),
    leg('recipes-web', 'Save button on a recipe', 'failed', ['recipes-api']),
  ],
)

const BUILD_FAILED = stopped(
  {
    reason: 'prerequisite-build-failed',
    legId: 'recipes-api',
    message: 'recipes-api is merged but does not build: 1 type error in src/saved.ts.',
  },
  [
    leg('recipes-api', 'Keep saved recipes', 'integrated'),
    leg('recipes-web', 'Save button on a recipe', 'blocked', ['recipes-api']),
  ],
)

const MERGE_FAILED = stopped(
  {
    reason: 'integration-failed',
    legId: 'recipes-web',
    message: 'recipes-web could not be merged: main moved while its checks ran.',
  },
  [
    leg('recipes-api', 'Keep saved recipes', 'integrated'),
    leg('recipes-web', 'Save button on a recipe', 'integration-failed', ['recipes-api']),
  ],
)

export type GroupStopNoteState = {
  id: string
  title: string
  description: string
  group: ProcessGroupRun
  steps?: readonly SceneStep[]
  /** On the group run's own page, where the answer finds it at this stop. */
  answeredAt?: ProcessGroupRun
}

const NOTE =
  'The saved list comes from the API now. Remove the old local copy instead of fixing its test.'

const written = (caption: string, value: string): readonly SceneStep[] => [
  { press: PARK_ANSWERS_COPY.addNote },
  { fill: caption, value },
]

/** Each state of a group stop's answers and their notes, by its id. */
export const GROUP_STOP_NOTE_STATES: readonly GroupStopNoteState[] = [
  {
    id: 'answers',
    title: 'A leg stopped: its answers',
    description:
      'Each answer is its own row with what it does and Add a note beside it; stopping the group run is a quiet link that asks first.',
    group: LEG_FAILED,
  },
  {
    id: 'note-open',
    title: 'A note for the leg’s agent',
    description:
      'Add a note beside “Run this leg again”: the field asks what the agent should know, as the leg’s new run reads it. The note goes only with that answer.',
    group: LEG_FAILED,
    steps: written('What should the agent know?', NOTE),
  },
  {
    id: 'note-for-later-legs',
    title: 'A note for the legs that need it',
    description:
      'At a merged project that does not build, the note reaches the legs started later that build on it, and the field says so.',
    group: BUILD_FAILED,
    steps: written(
      'What should the legs that need it know?',
      'The type is called SavedRecipe now, not Bookmark.',
    ),
  },
  {
    id: 'note-kept',
    title: 'A note no agent reads',
    description:
      'Trying a merge again starts no agent, so the field says the note is kept with the decision. How the leg is merged sits in the same row.',
    group: MERGE_FAILED,
    steps: written('A note to keep with this decision', 'main was moving; nothing to fix.'),
  },
  {
    id: 'too-late',
    title: 'An answer that came too late',
    description:
      'The group run had stopped again before the answer reached it: it says so, shows the stop it is at, and keeps the words, which the next note starts with.',
    group: LEG_FAILED,
    steps: [...written('What should the agent know?', NOTE), { press: 'Run this leg again' }],
    answeredAt: BUILD_FAILED,
  },
]
