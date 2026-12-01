import type { ProcessDefinition, ProcessRun, WorkScope } from 'thefactory-tools/types'

import type { PreviewProcessRunResponse } from '../../headless/api/generated/types.gen'
import {
  FAKE_GROUP_FOCUS_REQUIRED,
  FAKE_GROUP_LEGS_UNPLANNED,
  FAKE_GROUP_RUN_NEEDS_CHECKOUT,
} from './groupProcessLaunchConstants'
import { FAKE_GROUP_ID } from './projects'

export const FAKE_GROUP_PROCESS_RUN_ID = 'run-group-survey'

const definition = (
  id: string,
  name: string,
  steps: ProcessDefinition['steps'],
): ProcessDefinition => ({
  id,
  name,
  description: '',
  inputs: [{ name: 'focus', label: 'What to look at', kind: 'text', required: true }],
  steps,
  loops: [],
  version: 1,
  updatedAt: 0,
  scope: 'global',
  seeded: true,
})

/** A process a group runs as a whole: its agents only read the members and write up. */
export const FAKE_GROUP_SURVEY_PROCESS = definition('survey-group', 'Survey the group', [
  { id: 'read', name: 'Read each project', kind: 'agent', agentType: 'analyst' },
  { id: 'write-up', name: 'Write it up', kind: 'agent', agentType: 'report' },
  { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
])

/** A process a group cannot run: a step builds in a project's checkout. */
export const FAKE_GROUP_FIX_PROCESS = definition('fix-across', 'Fix across projects', [
  { id: 'plan', name: 'Plan the fix', kind: 'agent', agentType: 'planner' },
  { id: 'build', name: 'Build the fix', kind: 'agent', agentType: 'developer' },
  { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
])

/** A process a group runs with code changes: its planner writes the group story when none is picked, and its nested process step runs once per part of it, in that part's project. */
export const FAKE_GROUP_LEGS_PROCESS = definition('build-across', 'Build across projects', [
  { id: 'plan', name: 'Plan the change', kind: 'agent', agentType: 'planner' },
  { id: 'build', name: 'Build in each project', kind: 'process', processId: 'story' },
  { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
])

/** The steps of each process a group's run takes as legs, as the backend names them. */
const LEG_STEPS: Readonly<Record<string, readonly string[]>> = {
  [FAKE_GROUP_LEGS_PROCESS.id]: ['Build in each project'],
}

/** The step of each process a group's run cannot take, as the backend finds it: one that works in a checkout. */
const NEEDS_CHECKOUT: Readonly<Record<string, string>> = {
  [FAKE_GROUP_FIX_PROCESS.id]: 'Build the fix',
}

/** The processes a group's launch reads, by id. */
export const FAKE_GROUP_LAUNCH_PROCESSES: readonly ProcessDefinition[] = [
  FAKE_GROUP_SURVEY_PROCESS,
  FAKE_GROUP_LEGS_PROCESS,
  FAKE_GROUP_FIX_PROCESS,
]

/** What a group's launch filled in. */
export const FAKE_GROUP_LAUNCH_VALUES = { focus: 'Where do the projects log errors differently?' }

/** A launch's body as the fake reads it: where the run starts, what it starts, what it was given. */
export type FakeProcessLaunchBody = {
  scope?: WorkScope
  processId?: string
  inputValues?: Record<string, unknown>
  groupStoryId?: string
}

/**
 * A group's launch form as the backend reads it: what the process asks for, its
 * steps, and the first thing wrong — a value, or a step that works in a
 * project's checkout. `undefined` for a process the group cannot find.
 */
export function fakeGroupLaunchForm(
  body: FakeProcessLaunchBody,
): PreviewProcessRunResponse | undefined {
  const found = FAKE_GROUP_LAUNCH_PROCESSES.find((one) => one.id === body.processId)
  if (!found) return undefined
  const focus = body.inputValues?.focus
  const needs = NEEDS_CHECKOUT[found.id]
  const legSteps = LEG_STEPS[found.id] ?? []
  const problem =
    typeof focus !== 'string' || focus.trim() === ''
      ? FAKE_GROUP_FOCUS_REQUIRED
      : needs
        ? FAKE_GROUP_RUN_NEEDS_CHECKOUT(found.name, needs)
        : undefined
  return {
    scope: 'global',
    proposal: {
      processId: found.id,
      name: found.name,
      scope: 'global',
      steps: found.steps.map((step) => ({
        id: step.id,
        name: step.name,
        kind: step.kind,
        agent: step.kind === 'agent',
        ...(step.agentType ? { agentType: step.agentType } : {}),
      })),
    },
    inputs: found.inputs ?? [],
    ...(problem ? { problem } : {}),
    ...(legSteps.length > 0 ? { legSteps: [...legSteps] } : {}),
  }
}

/** A run the group owns, just started: no project stands in for it. */
export function fakeGroupProcessRun(groupId: string = FAKE_GROUP_ID): ProcessRun {
  return {
    id: FAKE_GROUP_PROCESS_RUN_ID,
    scope: { kind: 'group', groupId },
    groupId,
    title: FAKE_GROUP_SURVEY_PROCESS.name,
    status: 'running',
    loopCounts: {},
    ledger: [{ id: 'read-1', stepId: 'read', iteration: 1, status: 'running', startedAt: 0 }],
    startedAt: 0,
    updatedAt: 0,
    plan: {
      definitionId: FAKE_GROUP_SURVEY_PROCESS.id,
      definitionScope: 'global',
      definitionVersion: 1,
      name: FAKE_GROUP_SURVEY_PROCESS.name,
      steps: FAKE_GROUP_SURVEY_PROCESS.steps,
      loops: [],
      frozenAt: 0,
    },
  }
}

export const FAKE_GROUP_LEGS_RUN_ID = 'run-group-build-across'

/**
 * A group's run of “Build across projects” whose planning wrote no group story:
 * stopped on its legs step — or, with the group story attached, going on.
 */
export function fakeGroupLegsRun(
  groupStoryId?: string,
  groupId: string = FAKE_GROUP_ID,
): ProcessRun {
  return {
    id: FAKE_GROUP_LEGS_RUN_ID,
    scope: { kind: 'group', groupId },
    groupId,
    ...(groupStoryId ? { groupStoryId } : {}),
    title: FAKE_GROUP_LEGS_PROCESS.name,
    status: groupStoryId ? 'running' : 'parked',
    ...(groupStoryId
      ? {}
      : {
          park: {
            reason: 'step-errored' as const,
            stepId: 'build',
            message: FAKE_GROUP_LEGS_UNPLANNED,
            parkedAt: 0,
          },
        }),
    loopCounts: {},
    ledger: [
      {
        id: 'plan-1',
        stepId: 'plan',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        startedAt: 0,
        endedAt: 0,
      },
      {
        id: 'build-1',
        stepId: 'build',
        iteration: 1,
        status: groupStoryId ? 'running' : 'done',
        ...(groupStoryId
          ? {}
          : { outcome: 'errored' as const, summary: FAKE_GROUP_LEGS_UNPLANNED, endedAt: 0 }),
        startedAt: 0,
      },
    ] as ProcessRun['ledger'],
    startedAt: 0,
    updatedAt: 0,
    plan: {
      definitionId: FAKE_GROUP_LEGS_PROCESS.id,
      definitionScope: 'global',
      definitionVersion: 1,
      name: FAKE_GROUP_LEGS_PROCESS.name,
      steps: FAKE_GROUP_LEGS_PROCESS.steps,
      loops: [],
      frozenAt: 0,
    },
  }
}
