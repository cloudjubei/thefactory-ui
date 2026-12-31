import { useEffect, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { FilesProvider, processRunLaunchGrant, useProjects } from 'thefactory-ui/headless'
import { ProcessesView } from 'thefactory-ui/web'
import ProcessRunLaunchPanel from '../../src/web/compound/chat/ProcessRunLaunchPanel'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  FAKE_CAPPED_PROCESS,
  FAKE_CHECKS_PICK_PROCESSES,
  FAKE_CHECKS_PICKS_PROCESS,
  FAKE_ONE_SHOT_PROCESS,
  FAKE_REPEAT_FIXED_PROCESS,
  FAKE_REPEAT_PROCESS,
  FAKE_SMALL_LOOP_PROCESS,
  FAKE_STEP_RULES_CHECKS,
  FAKE_STEP_RULES_LIBRARY,
  FAKE_UNCAPPED_PROCESS,
  fakeStepRulesPreview,
} from '../../src/fakeBackend/fixtures/processStepRules'
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

const noop = () => {}

const ROUTES: FixtureRoutes = {
  '/api/v1/processes': () => FAKE_STEP_RULES_LIBRARY,
  '/api/v1/process-runs/statistics': () => [],
  '/api/v1/projects/{projectId}/checks': () => FAKE_STEP_RULES_CHECKS,
  '/api/v1/projects/{projectId}/notes': () => [],
  'POST /api/v1/process-runs/preview': (_, __, body) =>
    fakeStepRulesPreview((body as { processId?: string } | undefined)?.processId ?? ''),
}

function InProject({ children }: { children: ReactNode }) {
  const { projects, activeProjectId, setActiveProjectId } = useProjects()
  useEffect(() => {
    if (projects.length > 0 && activeProjectId !== FAKE_PROJECT_ID) {
      setActiveProjectId(FAKE_PROJECT_ID)
    }
  }, [projects, activeProjectId, setActiveProjectId])
  return activeProjectId === FAKE_PROJECT_ID ? children : null
}

/** The Processes tab open on one process, its editor opened when `edit` says. */
function Library({ selected, edit = false }: { selected: string; edit?: boolean }) {
  return (
    <OnFixtures routes={ROUTES}>
      <MemoryRouter>
        <div className="h-[720px] w-full">
          <InProject>
            <Click label={edit ? 'Edit' : undefined}>
              <ProcessesView selectedProcessId={selected} />
            </Click>
          </InProject>
        </div>
      </MemoryRouter>
    </OnFixtures>
  )
}

/** The launch card of a process from the library, its form filled as `asked` says. */
function Launch({
  id,
  processId,
  asked,
}: {
  id: string
  processId: string
  asked: Record<string, unknown>
}) {
  const grant = {
    ...processRunLaunchGrant({
      processId,
      chatRunner: 'cli',
      agent: { inputValues: asked },
      onLaunch: async () => {},
      onCancel: noop,
    }),
    id: `scene:${id}`,
  }
  return (
    <OnFixtures routes={ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <div className="w-full max-w-[720px]">
            <ProcessRunLaunchPanel
              grant={grant}
              scope={{ kind: 'project', projectId: FAKE_PROJECT_ID }}
              onDecideLater={noop}
            />
          </div>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

const CHECKS_SCENE: Scene = {
  id: 'process-checks-pick',
  title: 'Processes: a checks step picks its checks',
  component: 'ProcessesView, ProcessChecksPick',
  group: 'Process',
  description:
    'A checks step runs the project’s default battery, the battery plus named checks, the battery without them, or only named ones. The editor offers the four ways and, for the three that name checks, the project’s scanned checks to pick. A named check the project lacks stays shown, marked unknown. The process’s page says the pick under the step, and nothing for the default.',
  states: [
    {
      id: 'view',
      title: 'On the process’s page',
      description:
        'Four checks steps: the default says nothing, then “Default + test:e2e”, “Default without lint” and “Only build, test”.',
      render: () => <Library selected={FAKE_CHECKS_PICKS_PROCESS.id} />,
    },
    {
      id: 'edit-default',
      title: 'Editing: default',
      description: 'Checks: Default, and no checks to pick.',
      render: () => <Library selected={FAKE_CHECKS_PICK_PROCESSES.default.id} edit />,
    },
    {
      id: 'edit-plus',
      title: 'Editing: default plus',
      description: 'Default plus…, with test:e2e picked among the five scanned checks.',
      render: () => <Library selected={FAKE_CHECKS_PICK_PROCESSES.plus.id} edit />,
    },
    {
      id: 'edit-without',
      title: 'Editing: default without',
      description: 'Default without…, with lint picked.',
      render: () => <Library selected={FAKE_CHECKS_PICK_PROCESSES.without.id} edit />,
    },
    {
      id: 'edit-only',
      title: 'Editing: only',
      description: 'Only…, with build and test picked.',
      render: () => <Library selected={FAKE_CHECKS_PICK_PROCESSES.only.id} edit />,
    },
    {
      id: 'edit-unknown',
      title: 'Editing: a check the project lacks',
      description:
        'Only build and test:smoke. The project has no test:smoke: its chip is marked unknown, with the line saying a save is refused.',
      render: () => <Library selected={FAKE_CHECKS_PICK_PROCESSES.unknown.id} edit />,
    },
  ],
}

const FROM_INPUT_SCENE: Scene = {
  id: 'process-from-input',
  title: 'Processes: a step runs the process a launch names',
  component: 'ProcessesView, ProcessStepSourcePick, ProcessRunLaunchPanel, ProcessLaunchFields',
  group: 'Process',
  description:
    'A process step runs a fixed process, or the one a launch names in a text input of the process. The page says which input; the launch card asks for that input as a pick of every process the project can run with no story — one that asks for nothing included — the launched one left out.',
  states: [
    {
      id: 'view',
      title: 'On the process’s page',
      description: 'Round says “Runs the process the launch names in Process to repeat”.',
      render: () => <Library selected={FAKE_REPEAT_PROCESS.id} />,
    },
    {
      id: 'edit',
      title: 'Editing: named at launch',
      description:
        'Round’s Process switch is on Named at launch, picking the Process to repeat input; One per is gone.',
      render: () => <Library selected={FAKE_REPEAT_PROCESS.id} edit />,
    },
    {
      id: 'edit-fixed',
      title: 'Editing: a fixed process',
      description: 'The switch on Fixed, with the process id to run and One per beside it.',
      render: () => <Library selected={FAKE_REPEAT_FIXED_PROCESS.id} edit />,
    },
    {
      id: 'launch',
      title: 'Launch: pick the process',
      description:
        'Process to repeat is a pick of every process the project runs with no story — Improvement round, which asks for nothing, included; Build a story and Repeat a process itself left out. None picked yet.',
      render: () => <Launch id="from-input-launch" processId={FAKE_REPEAT_PROCESS.id} asked={{}} />,
    },
    {
      id: 'launch-picked',
      title: 'Launch: a process picked',
      description: 'Check a flow picked.',
      render: () => (
        <Launch
          id="from-input-picked"
          processId={FAKE_REPEAT_PROCESS.id}
          asked={{ process: 'check-a-flow' }}
        />
      ),
    },
  ],
}

const SPEND_CAP_SCENE: Scene = {
  id: 'process-spend-cap',
  title: 'Processes: spend cap and loop limits',
  component: 'ProcessesView, ProcessRunLaunchPanel, LaunchCapsFields',
  group: 'Process',
  description:
    'A process may carry a spend cap per run, which a launch with none gets. A loop takes 1 to 1000 attempts, and a loop the run takes on its own over 20 attempts needs the cap: the editor says so before a save. A launch starts its spend limit from the process’s cap over the project’s default.',
  states: [
    {
      id: 'view',
      title: 'On the process’s page',
      description: '“Spend cap per run: $15” under the description; the loop at most 50 attempts.',
      render: () => <Library selected={FAKE_CAPPED_PROCESS.id} />,
    },
    {
      id: 'edit-with-cap',
      title: 'Editing: with a spend cap',
      description: 'Spend cap per run (USD) holds 15; the 50-attempt loop says nothing.',
      render: () => <Library selected={FAKE_CAPPED_PROCESS.id} edit />,
    },
    {
      id: 'edit-no-cap',
      title: 'Editing: no spend cap, small loop',
      description: 'The field is empty; a 3-attempt loop needs none.',
      render: () => <Library selected={FAKE_SMALL_LOOP_PROCESS.id} edit />,
    },
    {
      id: 'large-loop-no-cap',
      title: 'Editing: large loop, no spend cap',
      description: 'The 50-attempt loop says “Over 20 attempts needs a spend cap”.',
      render: () => <Library selected={FAKE_UNCAPPED_PROCESS.id} edit />,
    },
    {
      id: 'launch-prefilled',
      title: 'Launch: spend limit from the process',
      description:
        'The project’s default is $5; the spend limit starts at the process’s $15, marked Process default.',
      render: () => (
        <Launch
          id="spend-cap-launch"
          processId={FAKE_CAPPED_PROCESS.id}
          asked={{ area: 'The settings screens' }}
        />
      ),
    },
  ],
}

const ONE_SHOT_SCENE: Scene = {
  id: 'process-one-shot',
  title: 'Processes: one-shot',
  component: 'ProcessesView',
  group: 'Process',
  description:
    'A process marked one-shot goes through its steps once and starts from a small window with just a model. The editor has one switch for it.',
  states: [
    {
      id: 'edit-on',
      title: 'Editing: one-shot',
      render: () => <Library selected={FAKE_ONE_SHOT_PROCESS.id} edit />,
    },
    {
      id: 'edit-off',
      title: 'Editing: not one-shot',
      render: () => <Library selected={FAKE_SMALL_LOOP_PROCESS.id} edit />,
    },
  ],
}

export const PROCESS_STEP_RULES_SCENES: Scene[] = [
  CHECKS_SCENE,
  FROM_INPUT_SCENE,
  SPEND_CAP_SCENE,
  ONE_SHOT_SCENE,
]
