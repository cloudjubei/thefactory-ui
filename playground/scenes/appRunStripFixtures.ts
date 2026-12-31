import {
  STRIP_RUN_ID,
  STRIP_TRANSCRIPTS,
  stripRunAt,
  type StripMoment,
} from '../../src/testing/appRunStripRuns'
import { FixtureRefusal, type FixtureRoutes, type SceneStep } from './onFixtures'

export { STRIP_PROJECT_ID } from '../../src/testing/appRunStripRuns'

/** A moment of the strip, what is pressed before it is drawn, and what the backend then says. */
export type StripCase = {
  id: string
  title: string
  description: string
  moment: StripMoment
  steps: readonly SceneStep[]
}

const OPENED: readonly SceneStep[] = [{ press: 'Show all' }]

export const STRIP_CASES: readonly StripCase[] = [
  {
    id: 'researching',
    title: 'Researching, all shown',
    description: 'The step it is on, the newest thing that happened, its steps and the feed.',
    moment: 'researching',
    steps: OPENED,
  },
  {
    id: 'writing',
    title: 'Writing, closed',
    description: 'As it starts: one line over the app, until Show all is pressed.',
    moment: 'writing',
    steps: [],
  },
  {
    id: 'writing-open',
    title: 'Writing, all shown',
    description: 'Three steps done, the fourth being written.',
    moment: 'writing',
    steps: OPENED,
  },
  {
    id: 'needs-you',
    title: 'Needs you: a site it has not used before',
    description: 'The permission in one line that names the site, answered here.',
    moment: 'needs-you',
    steps: OPENED,
  },
  {
    id: 'several',
    title: 'Needs you: two sites, one at a time',
    description: 'Each request is decided on its own.',
    moment: 'several',
    steps: [],
  },
  {
    id: 'question',
    title: 'Needs you: a question',
    description: 'Its ready answers as buttons, or the person’s own words.',
    moment: 'question',
    steps: [],
  },
  {
    id: 'gate',
    title: 'Needs you: something to check',
    description: 'Approve it here, or look closer in the full run.',
    moment: 'gate',
    steps: [],
  },
  {
    id: 'open-only',
    title: 'Needs you: more than buttons',
    description: 'A permission it cannot name plainly is only answered in the full run.',
    moment: 'open-only',
    steps: [],
  },
  {
    id: 'answer-refused',
    title: 'An answer that did not go through',
    description: 'Allow showed at once, was refused, and the ask is back.',
    moment: 'needs-you',
    steps: [{ press: 'Allow' }],
  },
  {
    id: 'waiting',
    title: 'Waiting on other work',
    description: 'Nothing is asked; it can be stopped.',
    moment: 'waiting',
    steps: [],
  },
  {
    id: 'failed',
    title: 'Stopped working',
    description: 'Why, in plain words, and Try again, which keeps what was done.',
    moment: 'failed',
    steps: OPENED,
  },
  {
    id: 'stopped',
    title: 'Stopped by the person',
    description: 'Try again takes it up where it stopped; Dismiss puts it away.',
    moment: 'stopped',
    steps: [],
  },
  {
    id: 'stop-confirm',
    title: 'Stop asks first',
    description: 'The run page’s own question before a run is ended.',
    moment: 'writing',
    steps: [{ press: 'Stop' }],
  },
  {
    id: 'finished',
    title: 'Finished',
    description: 'It stays until dismissed, or until the next run.',
    moment: 'finished',
    steps: OPENED,
  },
]

/** The reads the strip makes for one moment; every answer it sends is refused. */
export function stripRoutes(moment: StripMoment): FixtureRoutes {
  const run = stripRunAt(moment)
  return {
    '/api/v1/process-runs': () => [run],
    '/api/v1/process-runs/{runId}': () => run,
    '/api/v1/cli-runs/{runId}': ({ runId }) => ({
      id: runId,
      status: 'running',
      createdAt: run.startedAt,
      transcript: STRIP_TRANSCRIPTS[runId ?? ''] ?? [],
    }),
    [`POST /api/v1/process-runs/${STRIP_RUN_ID}/resume`]: () => {
      throw new FixtureRefusal(409, { message: 'The stop moved on.' })
    },
  }
}
