import { useState } from 'react'
import { processLaunchStarts, processRunLaunchGrant } from 'thefactory-ui/headless'
import { ModelChip, ProcessGroupRunsView } from 'thefactory-ui/web'
import ProcessRunLaunchPanel from '../../src/web/compound/chat/ProcessRunLaunchPanel'
import {
  FAKE_GROUP_FIX_PROCESS,
  FAKE_GROUP_LAUNCH_PROCESSES,
  FAKE_GROUP_LAUNCH_VALUES,
  FAKE_GROUP_SURVEY_PROCESS,
  fakeGroupLaunchForm,
  type FakeProcessLaunchBody,
} from '../../src/fakeBackend/fixtures/groupProcessLaunch'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  FAKE_REVIEW_RUN,
  fakeProcessRunsMatching,
} from '../../src/fakeBackend/fixtures/processRuns'
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

const noop = () => {}

const ROUTES: FixtureRoutes = {
  '/api/v1/processes': () => FAKE_GROUP_LAUNCH_PROCESSES,
  '/api/v1/process-group-runs': () => [],
  'POST /api/v1/process-runs/preview': (_, __, body) =>
    fakeGroupLaunchForm(body as FakeProcessLaunchBody),
  '/api/v1/process-runs/statistics': () => [],
}

/** The launch card's model chip, as a host fills it in: the same chip every launch picks its agent with. */
function AgentChip() {
  return (
    <ModelChip
      editable
      model="sonnet"
      activeConfig={{ id: 'cfg', name: 'Sonnet', provider: 'anthropic', model: 'sonnet' }}
      recents={[]}
      configs={[]}
      onPick={noop}
      onOpenSettings={noop}
      getPrice={async () => undefined}
      useCli={false}
      onToggleUseCli={noop}
      enabledClis={['claude-code']}
      activeCli="claude-code"
      onPickCli={noop}
      cliModels={[]}
      onPickCliModel={noop}
    />
  )
}

function Card({ processId, filled }: { processId: string; filled: boolean }) {
  const grant = processRunLaunchGrant({
    processId,
    chatRunner: 'api',
    ...(filled ? { agent: { inputValues: FAKE_GROUP_LAUNCH_VALUES } } : {}),
    onLaunch: async () => {},
    onCancel: noop,
  })
  return (
    <OnFixtures routes={ROUTES}>
      <div className="w-full max-w-[720px]">
        <ProcessRunLaunchPanel
          grant={grant}
          scope={{ kind: 'group', groupId: FAKE_GROUP_ID }}
          renderModelChip={() => <AgentChip />}
        />
      </div>
    </OnFixtures>
  )
}

type TabState = 'idle' | 'starting' | 'refused'

/** A launch already pressed in this state's own group, so states on one page never share one. */
function useSeeded(groupId: string, state: TabState): void {
  useState(() => {
    if (state === 'idle' || processLaunchStarts.read(`group:${groupId}`)) return undefined
    const sent =
      state === 'starting'
        ? new Promise<never>(() => {})
        : Promise.reject({
            isAxiosError: true,
            response: { status: 400, data: { error: 'The group’s agent limit is reached.' } },
          })
    void processLaunchStarts
      .start(`group:${groupId}`, FAKE_GROUP_SURVEY_PROCESS.id, () => sent)
      .catch(noop)
    return undefined
  })
}

function Tab({ state, open }: { state: TabState; open?: string }) {
  const groupId = state === 'idle' ? FAKE_GROUP_ID : `${FAKE_GROUP_ID}-${state}`
  useSeeded(groupId, state)
  return (
    <OnFixtures routes={ROUTES}>
      <div className="h-[420px] w-full">
        <Click label={open}>
          <ProcessGroupRunsView
            groupId={groupId}
            onSelectGroupRun={noop}
            onOpenRun={noop}
            launch={{
              chatRunner: 'api',
              agent: { inputValues: FAKE_GROUP_LAUNCH_VALUES },
              renderModelChip: () => <AgentChip />,
            }}
          />
        </Click>
      </div>
    </OnFixtures>
  )
}

const OWN_RUN_ROUTES: FixtureRoutes = {
  ...ROUTES,
  '/api/v1/process-runs': (_, query) => fakeProcessRunsMatching(query, [FAKE_REVIEW_RUN]),
}

/** The tab of a group that owns a run itself: a ticket's review, listed above its group runs. */
function OwnRunsTab() {
  return (
    <OnFixtures routes={OWN_RUN_ROUTES}>
      <div className="h-[420px] w-full">
        <ProcessGroupRunsView groupId={FAKE_GROUP_ID} onSelectGroupRun={noop} onOpenRun={noop} />
      </div>
    </OnFixtures>
  )
}

export const GROUP_PROCESS_LAUNCH_SCENES: Scene[] = [
  {
    id: 'group-process-launch',
    title: 'Start a run for a group',
    component: 'ProcessGroupRunsView · ProcessLaunchButton · ProcessRunLaunchPanel',
    group: 'Process',
    wide: true,
    description:
      'A group’s Processes tab starts any process the group can run, on the same launch card a project’s run starts from, model chip included. The form is read for the group: no base branch, no fake-data choice, no refs. A process with a step that works in a project’s checkout says so, and Start run waits. Start run closes the card at once; the button spins until the run opens under the group.',
    states: [
      {
        id: 'tab',
        title: 'Processes tab',
        description: 'Start a run sits beside Current and History, a menu when there are several.',
        render: () => <Tab state="idle" />,
      },
      {
        id: 'own-runs',
        title: 'Runs the group owns',
        description:
          'A run the group owns itself, such as a ticket’s review, is listed above the group runs, grouped by what it needs; it opens in place. With one there, the empty group-runs line is not shown.',
        render: () => <OwnRunsTab />,
      },
      {
        id: 'menu',
        title: 'Pick a process',
        description: 'Every process the group starts from a form.',
        overlay: true,
        render: () => <Tab state="idle" open="Start a run" />,
      },
      {
        id: 'can-start',
        title: 'Can start',
        description: `“${FAKE_GROUP_SURVEY_PROCESS.name}” reads the members and writes up: filled, Start run is ready.`,
        render: () => <Card processId={FAKE_GROUP_SURVEY_PROCESS.id} filled />,
      },
      {
        id: 'blank',
        title: 'Blank',
        description: 'Nothing filled yet: Start run says what it waits for.',
        render: () => <Card processId={FAKE_GROUP_SURVEY_PROCESS.id} filled={false} />,
      },
      {
        id: 'cannot-run',
        title: 'A group cannot run it',
        description: `“${FAKE_GROUP_FIX_PROCESS.name}” builds in a project’s checkout: the card names the step, and Start run waits.`,
        render: () => <Card processId={FAKE_GROUP_FIX_PROCESS.id} filled />,
      },
      {
        id: 'starting',
        title: 'Starting',
        description:
          'Start run was pressed: the card closed at once, and the button spins until the run opens.',
        render: () => <Tab state="starting" />,
      },
      {
        id: 'refused',
        title: 'Refused',
        description: 'The launch was refused: the card opens again as it was filled, and says why.',
        overlay: true,
        render: () => <Tab state="refused" />,
      },
    ],
  },
]
