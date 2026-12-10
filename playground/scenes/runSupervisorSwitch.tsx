import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  runSupervisorOn,
  useProjects,
  withRunSupervisor,
} from 'thefactory-ui/headless'
import { RunSupervisorSwitch } from 'thefactory-ui/web'
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import { RunManagerChip } from '../../src/web/compound/process/RunManagerChip'
import { ProcessGroupRunHeader } from '../../src/web/compound/process/ProcessGroupPipeline'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import {
  SUPERVISOR_SWITCH_CASES,
  SUPERVISOR_SWITCH_WHERE,
  supervisorSwitchCase,
  supervisorSwitchGrant,
  supervisorSwitchGroupRun,
  supervisorSwitchManagerView,
  supervisorSwitchRun,
  supervisorSwitchSentLine,
  supervisorSwitchWhere,
  type SupervisorSwitchCase,
  type SupervisorSwitchWhere,
} from './runSupervisorSwitchFixtures'
import { GROUP_RUN_HEADER_NOW } from './groupRunHeaderFixtures'
import { planFirstLaunchRoutes } from './supervisorQueueFixtures'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

/** The real story launch card on fixture answers; what Start run sent of the switch shows under it. */
function LaunchCard({ which }: { which: SupervisorSwitchCase }) {
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures key={which} routes={planFirstLaunchRoutes('on')}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <div className="flex w-full max-w-[640px] flex-col gap-2">
              <ApprovalPanel
                grant={supervisorSwitchGrant(which, (metadata) =>
                  setSent(supervisorSwitchSentLine(metadata)),
                )}
                projectId={FAKE_PROJECT_ID}
                onDecideLater={noop}
              />
              {sent !== undefined ? (
                <code className="px-3 text-[11px] text-(--text-muted)">{sent}</code>
              ) : null}
            </div>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

/** The run page's head chips: the manager's and the switch, which flips at once when pressed. */
function RunHead({ which, ended }: { which: SupervisorSwitchCase; ended: boolean }) {
  const [run, setRun] = useState(() => supervisorSwitchRun(which))
  return (
    <div className="flex items-center gap-2 rounded-md border border-(--border-subtle) bg-(--surface-base) px-3 py-2">
      <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">{run.title}</span>
      <RunManagerChip view={supervisorSwitchManagerView(run)} />
      <RunSupervisorSwitch
        on={runSupervisorOn(run)}
        {...(ended
          ? {}
          : { onSwitch: (enabled: boolean) => setRun((r) => withRunSupervisor(r, enabled, 2)) })}
      />
    </div>
  )
}

/** The group run page's head: the switch beside its chat, for the group run and every leg's run. */
function GroupHead({ which }: { which: SupervisorSwitchCase }) {
  const [group, setGroup] = useState(() => supervisorSwitchGroupRun(which))
  return (
    <div className="w-full max-w-[720px] overflow-hidden rounded-lg border border-(--border-subtle)">
      <ProcessGroupRunHeader
        group={group}
        now={GROUP_RUN_HEADER_NOW}
        supervisor={{
          on: runSupervisorOn(group),
          onSwitch: (enabled: boolean) => setGroup((g) => withRunSupervisor(g, enabled, 2)),
        }}
        onStop={noop}
        menu={[]}
      />
    </div>
  )
}

function Switched({ which, where }: { which: SupervisorSwitchCase; where: SupervisorSwitchWhere }) {
  if (where === 'launch') return <LaunchCard which={which} />
  if (where === 'group') return <GroupHead key={which} which={which} />
  return <RunHead key={`${which}-${where}`} which={which} ended={where === 'ended'} />
}

export const RUN_SUPERVISOR_SWITCH_SCENES: Scene[] = [
  {
    id: 'run-supervisor-switch',
    title: 'Run: Supervisor switch',
    component:
      'RunSupervisorSwitch · LaunchSupervisorHint · ApprovalPanel (startFeatureWork) · ProcessPipeline head · ProcessGroupRunHeader',
    group: 'Process',
    description:
      'Every launch card has a “Supervisor” chip beside the model chip, on by default: the project’s, group’s and Overseer’s supervisors handle the run. Off, the hint “Off: the supervisor leaves this run to you” shows under the chips and Start run sends supervisor: false — no supervisor answers, asks about or looks at the run or its nested runs, and every stop comes to you. The run page head carries the same chip beside the manager chip: it flips at once when pressed, and once the run has ended it only shows. The group run head carries it too, switching the group run and every leg’s run. The group story Run dialog, the chat’s group launch card and a process’s form launch card carry it on launch.',
    states: [
      ...SUPERVISOR_SWITCH_CASES.map((item) => ({
        id: `launch-${item.id}`,
        title: `Launch card: ${item.label}`,
        description: item.note,
        render: () => <LaunchCard which={item.id} />,
      })),
      {
        id: 'header-on',
        title: 'Run page head: on',
        description: 'Beside the manager chip, on; pressing it switches it off at once.',
        render: () => <RunHead which="on" ended={false} />,
      },
      {
        id: 'header-off',
        title: 'Run page head: off',
        description:
          'Off: the supervisor leaves the run to you; pressing it switches it on at once.',
        render: () => <RunHead which="off" ended={false} />,
      },
      {
        id: 'group-on',
        title: 'Group run head: on',
        description:
          'Beside the chat button; pressing it switches the group run and its legs’ runs off at once.',
        render: () => <GroupHead which="on" />,
      },
      {
        id: 'group-off',
        title: 'Group run head: off',
        description:
          'Off for the group run and every leg’s run; pressing it switches it on at once.',
        render: () => <GroupHead which="off" />,
      },
      {
        id: 'ended-off',
        title: 'Ended run',
        description: 'A run that ended shows how it was, with nothing to press.',
        render: () => <RunHead which="off" ended />,
      },
    ],
    controls: [
      {
        id: 'supervisor',
        label: 'Supervisor',
        kind: 'choice',
        options: SUPERVISOR_SWITCH_CASES.map(({ id, label }) => ({ id, label })),
        default: 'on',
      },
      {
        id: 'where',
        label: 'Where',
        kind: 'choice',
        options: SUPERVISOR_SWITCH_WHERE.map(({ id, label }) => ({ id, label })),
        default: 'launch',
      },
    ],
    presets: [
      {
        id: 'launch-off',
        name: 'Launch card, off',
        values: { supervisor: 'off', where: 'launch' },
      },
      {
        id: 'head-off',
        name: 'Run page head, off',
        values: { supervisor: 'off', where: 'header' },
      },
      {
        id: 'group-off',
        name: 'Group run head, off',
        values: { supervisor: 'off', where: 'group' },
      },
    ],
    play: (values) => (
      <Switched
        which={supervisorSwitchCase(values.supervisor)}
        where={supervisorSwitchWhere(values.where)}
      />
    ),
  },
]
