import type { ProcessRun } from 'thefactory-tools/types'

import { PLAN_APPROVED_RUNS } from './planGateFixtures'

type Listed = Pick<
  ProcessRun,
  'id' | 'title' | 'projectId' | 'storyId' | 'status' | 'input' | 'ledger'
>

const [planning, building] = PLAN_APPROVED_RUNS as unknown as Listed[]

/** The planning run whose page shows the line. */
export const PLANNING_RUN: Listed = { ...planning!, title: 'Plan: dark mode across the app' }

/** The run its approved plan started, still building. */
export const BUILDING_RUN: Listed = { ...building!, title: 'Dark mode across the app' }

/** The story's runs while the build goes on. */
export const PLANNING_RUN_BUILDING: Listed[] = [PLANNING_RUN, BUILDING_RUN]

/** The story's runs once the build finished: the line still leads to it. */
export const PLANNING_RUN_BUILT: Listed[] = [PLANNING_RUN, { ...BUILDING_RUN, status: 'succeeded' }]
