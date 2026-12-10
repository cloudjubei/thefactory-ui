import { useState, type ReactNode } from 'react'
import type { ProcessGroupLeg } from 'thefactory-tools/types'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  processGroupLegRows,
  processGroupWithLegBase,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import { ProcessGroupLegCard } from '../../src/web/compound/process/ProcessGroupPipeline'
import ProcessGroupLegSettingsDialog from '../../src/web/compound/process/ProcessGroupLegSettingsDialog'
import ProcessGroupParkReview from '../../src/web/compound/process/ProcessGroupParkReview'
import type { Scene, SceneState } from '../showcase/types'
import { LEG_SETTINGS_STATES, type LegSettingsStateId } from './groupLegSettingsFixtures'

const noop = () => undefined
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** Signed out with no backend: the stop's note box reads nothing, so a state draws only what it is given. */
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

/** The group page's legs in one state; Leg settings opens the form, and saving shows the change at once. */
function Legs({
  id,
  open,
  width = 720,
}: {
  id: LegSettingsStateId
  open?: string
  width?: number
}) {
  const [group, setGroup] = useState(LEG_SETTINGS_STATES[id])
  const [settingsLeg, setSettingsLeg] = useState<ProcessGroupLeg | undefined>(
    open ? group.legs.find((l) => l.id === open) : undefined,
  )
  return (
    <Offline>
      <div className="flex flex-col gap-3 p-4" style={{ maxWidth: width }}>
        {group.park ? (
          <ProcessGroupParkReview
            group={group}
            onResume={async () => true}
            onLegSettings={setSettingsLeg}
          />
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2">
          {processGroupLegRows(group)
            .flat()
            .map((row) => (
              <ProcessGroupLegCard
                key={row.leg.id}
                row={row}
                delivery={undefined}
                now={0}
                onOpen={noop}
                onMarkLanded={noop}
                onSettings={setSettingsLeg}
              />
            ))}
        </div>
        {settingsLeg ? (
          <ProcessGroupLegSettingsDialog
            group={group}
            leg={settingsLeg}
            setLegBase={async (legId, change) => {
              setGroup((g) => processGroupWithLegBase(g, legId, change))
              return true
            }}
            onClose={() => setSettingsLeg(undefined)}
          />
        ) : null}
      </div>
    </Offline>
  )
}

const states: SceneState[] = [
  {
    id: 'failed-to-start',
    title: 'A leg that could not start',
    description:
      'Its base was the branch of a ticket it waited on, gone without having merged the way Overseer could tell. Its card says why and offers Leg settings; saving shows the new base on the card at once.',
    render: () => <Legs id="failed-to-start" />,
  },
  {
    id: 'settings-open',
    overlay: true,
    title: 'Leg settings',
    description:
      'The base branch, typed — empty starts from the project’s usual branch — and, in a group run that builds on branches, an earlier leg of the same project to stack on. Save is off until something changed.',
    render: () => <Legs id="failed-to-start" open="shop-admin" />,
  },
  {
    id: 'stack-options',
    overlay: true,
    title: 'Stacking on an earlier leg',
    description:
      'A leg still waiting to start, with an earlier leg of its project above it: the form offers that leg to stack on.',
    render: () => <Legs id="waiting-to-start" open="shop-api-2" />,
  },
  {
    id: 'park',
    title: 'From the group’s stop',
    description:
      'When the group run stops because the leg could not start, Change its base sits beside Run this leg again and opens the same form.',
    render: () => <Legs id="park" />,
  },
  {
    id: 'fell-back',
    title: 'Started from the usual branch',
    description:
      'The ticket it waited on merged and its branch is gone, so the leg started from the project’s usual branch; its card says so. Its run still waits for that ticket before its proof.',
    render: () => <Legs id="fell-back" />,
  },
  {
    id: 'settings-open-phone',
    overlay: true,
    title: 'Leg settings, on a phone',
    description: 'The small-screen width: the mobile app’s native page follows this.',
    render: () => <Legs id="failed-to-start" open="shop-admin" width={390} />,
  },
]

export const GROUP_LEG_SETTINGS_SCENES: Scene[] = [
  {
    id: 'group-leg-settings',
    title: 'Leg settings: where a leg starts',
    component: 'ProcessGroupLegCard + ProcessGroupLegSettingsDialog',
    group: 'Process',
    description:
      'Change a leg’s base branch or stacking while no run of it is going — before it starts or after it could not — from its card or from the group’s stop. A leg whose waited-on ticket merged and is gone starts from the project’s usual branch, and says so.',
    states,
  },
]
