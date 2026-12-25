import type { ProcessRun } from 'thefactory-tools/types'
import { PARK_ANSWERS_COPY, parkNoteCopy } from 'thefactory-ui/headless'

import { staleRoutes } from '../testing/pipelinePressesFixtures'
import { MANAGER_PICK_RUN } from './managerPickFixtures'
import type { FixtureRoutes, SceneStep } from './onFixtures'
import { STOP_CHANGED_WORDS } from './stopChangedFixtures'

/** A run that stops again while its page still shows the stop before. */
export const TOO_LATE_RUN = {
  ...MANAGER_PICK_RUN,
  id: 'run-too-late',
  manager: undefined,
} as unknown as ProcessRun

const NOW = {
  ...TOO_LATE_RUN,
  park: { ...TOO_LATE_RUN.park!, parkedAt: TOO_LATE_RUN.park!.parkedAt + 60_000 },
  updatedAt: TOO_LATE_RUN.updatedAt + 60_000,
} as ProcessRun

/** Reads of the run's page whose answer the host refuses as the run is at its next stop. */
export const tooLateRoutes = (): FixtureRoutes => staleRoutes(TOO_LATE_RUN, NOW, () => {})

const ASKED = parkNoteCopy('retry')

/** A person adds a note to the first answer and sends it. */
export const TOO_LATE_STEPS: readonly SceneStep[] = [
  { press: PARK_ANSWERS_COPY.addNote },
  { fill: ASKED.prompt, value: STOP_CHANGED_WORDS },
  { press: ASKED.submitLabel },
]
