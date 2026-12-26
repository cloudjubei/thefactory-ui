import type { ReactNode } from 'react'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  processGroupBadge,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import StatusPill from '../../src/web/compound/chips/ToneBadge'
import ProcessGroupParkReview from '../../src/web/compound/process/ProcessGroupParkReview'
import type { Scene, SceneState } from '../showcase/types'
import { GROUP_STOP_HELD_STATES, type GroupStopHeldStateId } from './groupStopHeldFixtures'

const noop = () => undefined
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

function Offline({ children }: { children: ReactNode }) {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>{children}</FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

/** The group run's header pill and its stop, as the group page draws them. */
function Stop({ id, width = 720 }: { id: GroupStopHeldStateId; width?: number }) {
  const group = GROUP_STOP_HELD_STATES[id]
  const badge = processGroupBadge(group)
  return (
    <Offline>
      <div className="flex flex-col gap-3 p-4" style={{ maxWidth: width }}>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-(--text-primary)">{group.title}</span>
          <StatusPill tone={badge.tone}>{badge.label}</StatusPill>
        </div>
        <ProcessGroupParkReview group={group} onResume={async () => true} />
      </div>
    </Offline>
  )
}

const states: SceneState[] = [
  {
    id: 'held',
    title: 'The manager holds the group’s stop',
    description:
      'The merged result fails on files outside the leg’s change, so the manager holds the stop on its cause. The pill reads Manager on it, the stop leads with what it waits on, in the running tone, and is counted nowhere as needing you; its answers stay for the person.',
    render: () => <Stop id="held" />,
  },
  {
    id: 'gave-up',
    title: 'The manager gave the stop back',
    description:
      'Once the manager no longer holds it the stop is the person’s again: Needs you, the on-hold tone, and no manager line.',
    render: () => <Stop id="gave-up" />,
  },
  {
    id: 'held-phone',
    title: 'Held, on a phone',
    description: 'The small-screen width: the mobile app’s native page follows this.',
    render: () => <Stop id="held" width={390} />,
  },
]

export const GROUP_STOP_HELD_SCENES: Scene[] = [
  {
    id: 'group-stop-held',
    title: 'A group stop the manager holds',
    component: 'ProcessGroupParkReview + group run pill',
    group: 'Process',
    description:
      'A group run’s own stop the agent manager holds on its cause reads like a run’s stop the manager has: Manager on it, what it waits on, the answers still there.',
    states,
  },
]
