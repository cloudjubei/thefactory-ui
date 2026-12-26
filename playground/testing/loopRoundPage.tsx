import type { ComponentType } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ProcessPark, ProcessRun } from 'thefactory-tools/types'
import {
  FilesProvider,
  PROCESS_PUBLISH_NOW_COPY,
  PROCESS_REVIVE_COPY,
  PROCESS_TURN_LIMIT_EDIT_LABEL,
} from 'thefactory-ui/headless'
import { expect, it } from 'vitest'

import { fakeGoalLoopScene, fakeGoalRoundRun } from '../../src/fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW as NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { AGENT_PAUSE_COPY } from '../../src/headless/utils/processAgentPauseConstants'
import type { ProcessRunWithPause } from '../../src/headless/utils/processAgentPauseTypes'
import { PROCESS_PUBLISH_BRANCH_INPUT_KEY } from '../../src/headless/utils/processDeliveryConstants'
import { OnFixtures } from '../scenes/onFixtures'
import { pipelineRoutes } from './pipelinePressesFixtures'

const WAIT = { timeout: 20_000 }
const TEST_MS = 60_000

const LOOP = fakeGoalLoopScene('working', { now: NOW }).loop!
const ROUND = fakeGoalRoundRun({ ...LOOP, live: { ...LOOP.live!, step: 'Build' } }, NOW)!

const parked = (park: Partial<ProcessPark> & Pick<ProcessPark, 'reason'>): Partial<ProcessRun> => ({
  status: 'parked',
  park: { stepId: 'build', message: 'Every place is taken.', parkedAt: NOW, ...park },
})

/** What a run's page offers a person to do to the run, by what the run is at. */
const STATES: readonly [string, Partial<ProcessRunWithPause>, readonly string[]][] = [
  ['is at work', {}, ['Stop the run', PROCESS_TURN_LIMIT_EDIT_LABEL, 'Manager · ']],
  ['waits for a free place', parked({ reason: 'waiting-on-blockers' }), ['Stop here']],
  [
    'ran out of tries',
    parked({ reason: 'loop-exhausted', stepId: 'checks', message: 'The checks still fail.' }),
    ['Try again', 'Accept and carry on', 'Stop here'],
  ],
  [
    'has a paused agent',
    {
      agentPause: {
        stepId: 'build',
        entryId: `${ROUND.id}-build`,
        runner: 'cli',
        cause: 'asleep',
        reason: 'The computer went to sleep during Build.',
        since: NOW,
        canResume: true,
        actions: ['resume', 'retry', 'stop'],
      },
    },
    [AGENT_PAUSE_COPY.resume, AGENT_PAUSE_COPY.retry, AGENT_PAUSE_COPY.stop],
  ],
  [
    'could publish its work',
    {
      ...parked({ reason: 'waiting-on-blockers' }),
      input: { [PROCESS_PUBLISH_BRANCH_INPUT_KEY]: 'feature/x' },
    },
    [PROCESS_PUBLISH_NOW_COPY.action],
  ],
  [
    'was stopped',
    { status: 'cancelled', cursor: undefined, error: 'Cancelled.' },
    [PROCESS_REVIVE_COPY.label],
  ],
]

/** A goal loop's round on its run's page, beside the same run without a loop: only its loop acts on it. */
export function loopRoundPage(Pipeline: ComponentType<{ runId: string }>): void {
  const offered = async (run: ProcessRun, acts: readonly string[]) => {
    render(
      <OnFixtures routes={pipelineRoutes(run, () => {})}>
        <FilesProvider>
          <MemoryRouter>
            <Pipeline runId={run.id} />
          </MemoryRouter>
        </FilesProvider>
      </OnFixtures>,
    )
    await screen.findAllByText('Build', undefined, WAIT)
    await act(async () => undefined)
    const shown = [...screen.queryAllByRole('button'), ...screen.queryAllByText(/^Manager · /)].map(
      (control) => control.getAttribute('aria-label') ?? control.textContent ?? '',
    )
    cleanup()
    return acts.filter((name) => shown.some((label) => label.startsWith(name)))
  }

  it.each(STATES)(
    'offers nothing to do to a round that %s, which its loop alone acts on',
    async (state, over, acts) => {
      const round = { ...ROUND, ...over, id: `round ${state}` } as ProcessRun
      const { goalRound: _, ...ordinary } = round
      expect(await offered({ ...ordinary, id: `run ${state}` }, acts)).toEqual(acts)
      expect(await offered(round, acts)).toEqual([])
    },
    TEST_MS,
  )
}
