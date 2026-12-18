import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  processManagerBudgetView,
  processRunManagerView,
  useProjects,
} from 'thefactory-ui/headless'
import { LaunchManagerChip, ModelChip, RunManagerChip } from 'thefactory-ui/web'
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'
import {
  LAUNCH_MANAGER_CASES,
  LAUNCH_MANAGER_WHERE,
  launchManagerCase,
  launchManagerGrant,
  launchManagerRoutes,
  launchManagerRun,
  launchManagerSentLine,
  launchManagerWhere,
  useLaunchManagerPlay,
  type LaunchManagerCase,
  type LaunchManagerWhere,
} from './launchManagerFixtures'
import { boardLaunchChipProps } from './supervisorQueueFixtures'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(FAKE_PROJECT_ID), [setActiveProjectId])
  return children
}

/** The chip on its own, unfolded, with what Start run would send under it. */
function Chip({ which }: { which: LaunchManagerCase }) {
  const play = useLaunchManagerPlay(which)
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-base) p-3">
      <LaunchManagerChip
        view={play.view}
        modelSlot={play.modelSlot}
        renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
        defaultOpen
        onLimit={play.onLimit}
        onAutonomy={play.onAutonomy}
      />
      <code className="text-[11px] text-(--text-muted)">{play.sent}</code>
    </div>
  )
}

/** The real story launch card on fixture answers, the project's manager defaults read from the fake backend. */
function LaunchCard({ which }: { which: LaunchManagerCase }) {
  const [sent, setSent] = useState<string>()
  return (
    <OnFixtures key={which} routes={launchManagerRoutes()}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <div className="flex w-full max-w-[640px] flex-col gap-2">
              <ApprovalPanel
                grant={launchManagerGrant(which, (metadata) =>
                  setSent(launchManagerSentLine(metadata)),
                )}
                projectId={FAKE_PROJECT_ID}
                renderModelChip={(slot) => <ModelChip {...boardLaunchChipProps(slot)} />}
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

/** The run page's head: one read-only manager chip, what it froze on hover. */
function RunHead({ which }: { which: LaunchManagerCase }) {
  const run = launchManagerRun(which)
  const view = processRunManagerView(run, 1)
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-1 rounded-md border border-(--border-subtle) bg-(--surface-base) px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="mr-auto text-[13px] font-semibold text-(--text-primary)">{run.title}</span>
        <RunManagerChip view={view} budget={processManagerBudgetView(run)} />
      </div>
      <span className="text-[11px] text-(--text-muted)">{view.detail}</span>
    </div>
  )
}

function Shown({ which, where }: { which: LaunchManagerCase; where: LaunchManagerWhere }) {
  if (where === 'launch') return <LaunchCard which={which} />
  if (where === 'head') return <RunHead which={which} />
  return <Chip key={which} which={which} />
}

export const LAUNCH_MANAGER_SCENES: Scene[] = [
  {
    id: 'launch-manager-chip',
    title: 'Launch: Manager chip',
    component: 'LaunchManagerChip · ApprovalPanel (startFeatureWork) · RunManagerChip',
    group: 'Process',
    description:
      'Every run has a manager; nothing turns it off. Each launch card shows it as one folded row, “Manager · model” with how far it goes and its limits. Open, it picks the manager’s model through the app’s model chip (the run’s model until one is picked), how far it goes — Recommend, Act or Full auto — and its turns, spend, time and questions, each starting from the agent’s ask, else the scope’s defaults. A limit that cannot be one keeps it open and holds Start run. Start run sends only what was asked or picked; the run page head then shows the frozen manager read-only.',
    states: [
      ...LAUNCH_MANAGER_CASES.map((item) => ({
        id: `chip-${item.id}`,
        title: `Chip: ${item.label}`,
        description: item.note,
        render: () => <Chip which={item.id} />,
      })),
      {
        id: 'launch-defaults',
        title: 'Launch card: project defaults',
        description:
          'The story launch card reads the project’s manager defaults: 12 turns, $6, 1h 30m, 3 questions, on the run’s model.',
        render: () => <LaunchCard which="defaults" />,
      },
      {
        id: 'launch-recommend',
        title: 'Launch card: agent asked for Recommend',
        description: 'The agent’s ask named Recommend: the row says so, and Start run sends it.',
        render: () => <LaunchCard which="recommend" />,
      },
      {
        id: 'head-defaults',
        title: 'Run page head',
        description:
          'One read-only chip: the manager on the run’s model, the frozen limits beside.',
        render: () => <RunHead which="defaults" />,
      },
      {
        id: 'head-edited',
        title: 'Run page head: own model and limits',
        description:
          'The manager runs on the model picked for it, with the limits typed at launch.',
        render: () => <RunHead which="edited" />,
      },
    ],
    controls: [
      {
        id: 'manager',
        label: 'Manager',
        kind: 'choice',
        options: LAUNCH_MANAGER_CASES.map(({ id, label }) => ({ id, label })),
        default: 'defaults',
      },
      {
        id: 'where',
        label: 'Where',
        kind: 'choice',
        options: LAUNCH_MANAGER_WHERE.map(({ id, label }) => ({ id, label })),
        default: 'chip',
      },
    ],
    presets: [
      { id: 'full-auto', name: 'Full auto', values: { manager: 'full-auto', where: 'chip' } },
      { id: 'launch', name: 'Launch card', values: { manager: 'defaults', where: 'launch' } },
      { id: 'head', name: 'Run page head', values: { manager: 'edited', where: 'head' } },
    ],
    play: (values) => (
      <Shown
        which={launchManagerCase(values.manager).id}
        where={launchManagerWhere(values.where)}
      />
    ),
  },
]
