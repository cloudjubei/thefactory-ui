import { useState, type ReactNode } from 'react'
import {
  groupSignOffDemoAsked,
  groupSignOffDemoDraft,
  groupSignOffDemoRebuilding,
  groupSignOffDemoScreen,
  groupSignOffDemoStopped,
  type GroupSignOffDemoState,
} from 'thefactory-ui/headless'
import { GroupSignOffDemoCard } from 'thefactory-ui/web'
import type { ProcessGroupDemoView } from 'thefactory-tools/types'

import type { Scene } from '../showcase/types'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>

const NOW = 1_765_100_000_000
const BRANCH = 'demo/eng-214-seed-renewals'

export const GROUP_SIGN_OFF_DEMO_REPOS = [
  { legId: 'leg-be', name: 'acme-be' },
  { legId: 'leg-web', name: 'acme-web' },
]

const BE_ADDS = 'POST /dev/seed-renewals fills three earlier months'
const WEB_ADDS = 'Simulations → Seed renewals'

const demo = (
  state: ProcessGroupDemoView['state'],
  legs: ProcessGroupDemoView['legs'],
): ProcessGroupDemoView => ({
  groupRunId: 'group-1',
  branch: BRANCH,
  note: 'Seed three earlier months of renewals, and a Simulations entry that calls it.',
  by: 'person',
  startedAt: NOW - 134_000,
  state,
  legs,
})

const READY_LEGS: ProcessGroupDemoView['legs'] = [
  {
    legId: 'leg-be',
    projectId: 'acme-be',
    status: 'ready',
    adds: BE_ADDS,
    howTo: 'Call it once per account; it is idempotent.',
    checks: ['Typecheck', 'Build'],
  },
  {
    legId: 'leg-web',
    projectId: 'acme-web',
    status: 'ready',
    adds: WEB_ADDS,
    howTo: 'Open Simulations → Seed renewals, then reload the plan page.',
    checks: ['Typecheck', 'Build'],
  },
]

export type GroupSignOffDemoStateId =
  | 'ask'
  | 'ask-one-repo'
  | 'building'
  | 'ready'
  | 'change'
  | 'out-of-date'
  | 'failed'
  | 'stopped'

const DEMOS: Record<GroupSignOffDemoStateId, ProcessGroupDemoView | undefined> = {
  ask: undefined,
  'ask-one-repo': undefined,
  building: demo('building', [
    { legId: 'leg-be', projectId: 'acme-be', status: 'building' },
    { legId: 'leg-web', projectId: 'acme-web', status: 'waiting', waitsFor: ['acme-be'] },
  ]),
  ready: demo('ready', READY_LEGS),
  change: demo('ready', READY_LEGS),
  'out-of-date': demo('stale', [
    { ...READY_LEGS[0]!, status: 'stale' },
    { ...READY_LEGS[1]!, status: 'stale' },
  ]),
  failed: demo('failed', [
    READY_LEGS[0]!,
    {
      legId: 'leg-web',
      projectId: 'acme-web',
      status: 'failed',
      adds: WEB_ADDS,
      error:
        'Typecheck: src/lib/dev/seed-renewals.ts(12,3): Type string is not assignable to number.',
    },
  ]),
  stopped: demo('stopped', [
    READY_LEGS[0]!,
    { legId: 'leg-web', projectId: 'acme-web', status: 'stopped' },
  ]),
}

const NOTE = 'Seed three earlier months of renewals, and a Simulations entry that calls it.'

function initial(id: GroupSignOffDemoStateId): GroupSignOffDemoState {
  const shown = DEMOS[id]
  const draft =
    id === 'ask-one-repo'
      ? { note: NOTE, legIds: ['leg-be'] }
      : groupSignOffDemoDraft(GROUP_SIGN_OFF_DEMO_REPOS, id === 'change' ? shown : undefined)
  return {
    data: { canBuild: id !== 'building', ...(shown ? { demo: shown } : {}) },
    editing: id === 'change',
    draft,
    acting: undefined,
    error: null,
  }
}

/** The demo card in one state; every action moves it on at once, as the store shows it. */
export function GroupSignOffDemoShowcase({ id }: { id: GroupSignOffDemoStateId }) {
  const [held, setHeld] = useState<GroupSignOffDemoState>(() => initial(id))
  const screen = groupSignOffDemoScreen(held, GROUP_SIGN_OFF_DEMO_REPOS)
  if (!screen) return null
  const show = (
    next: ProcessGroupDemoView | undefined,
    patch: Partial<GroupSignOffDemoState> = {},
  ) =>
    setHeld((was) => ({
      ...was,
      ...patch,
      data: { canBuild: next?.state !== 'building', ...(next ? { demo: next } : {}) },
    }))
  const done = async () => true
  return (
    <GroupSignOffDemoCard
      screen={screen}
      acting={held.acting}
      error={held.error}
      now={NOW}
      setNote={(note) => setHeld((was) => ({ ...was, draft: { ...was.draft, note } }))}
      toggleRepo={(legId) =>
        setHeld((was) => ({
          ...was,
          draft: {
            ...was.draft,
            legIds: was.draft.legIds.includes(legId)
              ? was.draft.legIds.filter((one) => one !== legId)
              : [...was.draft.legIds, legId],
          },
        }))
      }
      startChange={() =>
        setHeld((was) => ({
          ...was,
          editing: true,
          draft: groupSignOffDemoDraft(GROUP_SIGN_OFF_DEMO_REPOS, was.data?.demo),
        }))
      }
      cancelChange={() => setHeld((was) => ({ ...was, editing: false }))}
      build={() => {
        show(
          {
            ...groupSignOffDemoAsked(held.draft, GROUP_SIGN_OFF_DEMO_REPOS, 'group-1', NOW - 4_000),
            branch: BRANCH,
          },
          { editing: false },
        )
        return done()
      }}
      rebuild={() => {
        if (held.data?.demo) show(groupSignOffDemoRebuilding(held.data.demo, NOW - 4_000))
        return done()
      }}
      stop={() => {
        if (held.data?.demo) show(groupSignOffDemoStopped(held.data.demo))
        return done()
      }}
      remove={() => {
        show(undefined, { editing: false, draft: groupSignOffDemoDraft(GROUP_SIGN_OFF_DEMO_REPOS) })
        return done()
      }}
    />
  )
}

const STATES: Record<GroupSignOffDemoStateId, { title: string; description: string }> = {
  ask: {
    title: 'Ask',
    description: 'After the update is posted: what the demo should have, every repo ticked.',
  },
  'ask-one-repo': {
    title: 'Ask, one repo',
    description: 'A repo unticked is left out of the demo.',
  },
  building: {
    title: 'Building',
    description:
      'Repos build in order; a repo waits for the ones it builds on. Stop keeps the pull requests.',
  },
  ready: {
    title: 'Ready to record',
    description:
      'The branch and what it adds per repo, the checkout to copy, how to use it, what passed.',
  },
  change: {
    title: 'Change the demo',
    description: 'The ask again, written as it was; building it deletes the old branches first.',
  },
  'out-of-date': {
    title: 'Out of date',
    description: 'Publish again moved the pull requests: rebuild replays the demo onto them.',
  },
  failed: {
    title: 'Failed',
    description: 'Each repo says why; Try again builds the failed ones afresh.',
  },
  stopped: {
    title: 'Stopped',
    description: 'Stopped by the person or a restart; Try again picks it up.',
  },
}

export const GROUP_SIGN_OFF_DEMO_SCENES: Scene[] = [
  {
    id: 'group-sign-off-demo',
    title: 'Demo for the recording',
    component: 'GroupSignOffDemoCard',
    group: 'Process',
    description:
      'At the group sign-off, right above Still to record: a demo branch per repo on top of the pull requests, for recording the walkthrough. Never merged; deleted when the ticket completes.',
    states: (Object.keys(STATES) as GroupSignOffDemoStateId[]).map((id) => ({
      id,
      ...STATES[id],
      render: () => page(<GroupSignOffDemoShowcase id={id} />),
    })),
  },
]
