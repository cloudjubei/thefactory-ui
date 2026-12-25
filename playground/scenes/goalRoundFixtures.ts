import type { ProcessRun } from 'thefactory-tools/types'
import { FAKE_GOAL_LOOP_NOW } from '../../src/fakeBackend/fixtures/goalLoopConstants'
import { fakeGoalLoopScene, fakeGoalRoundRun } from '../../src/fakeBackend/fixtures/goalLoops'

const { loop } = fakeGoalLoopScene('working', { now: FAKE_GOAL_LOOP_NOW })

/** The run of the sample loop's round while its agent builds, read at `FAKE_GOAL_LOOP_NOW`. */
export const GOAL_ROUND_RUN: ProcessRun = fakeGoalRoundRun(
  { ...loop!, live: { ...loop!.live!, step: 'Build' } },
  FAKE_GOAL_LOOP_NOW,
)!
