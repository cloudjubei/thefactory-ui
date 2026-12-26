import type { ReactNode } from 'react'
import { testSessionDisplay } from 'thefactory-ui/headless'
import { TestWithMePanel } from 'thefactory-ui/web'
import RunModelChip from '../../src/web/compound/chat/signoff/RunModelChip'
import type { Scene, SceneState } from '../showcase/types'
import { TEST_WITH_ME_STATES, type TestWithMeState } from './testWithMeFixtures'

const noop = () => {}

function Column({ children }: { children: ReactNode }) {
  return <div className="max-w-2xl p-4">{children}</div>
}

function Phone({ children }: { children: ReactNode }) {
  return <div className="w-[390px] max-w-full p-4">{children}</div>
}

function Block({ state, confirmingStop }: { state: TestWithMeState; confirmingStop?: boolean }) {
  const display = testSessionDisplay(TEST_WITH_ME_STATES[state])
  if (!display) return null
  return (
    <TestWithMePanel
      display={display}
      onStart={noop}
      onStop={noop}
      onOpenChat={noop}
      modelChip={
        <RunModelChip
          model={{ tool: 'claude-code', tag: 'CLI', model: 'Opus 5.5', effort: undefined }}
        />
      }
      {...(confirmingStop ? { confirmingStop } : {})}
    />
  )
}

const STATES: Array<{ id: TestWithMeState; title: string; description: string; phone?: true }> = [
  {
    id: 'idle',
    title: 'Ready to start',
    description: 'The run waits at its sign-off; one press serves the app from this work.',
    phone: true,
  },
  {
    id: 'starting',
    title: 'Starting',
    description: 'Shown the moment the person presses, before the backend answers.',
    phone: true,
  },
  {
    id: 'just-up',
    title: 'Just up',
    description: 'Served and followed; nothing worth reporting yet.',
  },
  {
    id: 'running',
    title: 'Running, with findings',
    description:
      'The app to open, the data environment, counts, the latest error, warning and change lines, and proof newest first.',
    phone: true,
  },
  {
    id: 'stopping',
    title: 'Stopping',
    description: 'Shown the moment the person confirms the stop.',
    phone: true,
  },
  {
    id: 'stopped',
    title: 'Stopped',
    description: 'Taken down by the person; log and proof stay, and it can start again.',
    phone: true,
  },
  {
    id: 'run-ended',
    title: 'Stopped as the run ended',
    description: 'Stopped by the run ending, which says so; nothing new can start.',
  },
  {
    id: 'failed',
    title: 'Could not start',
    description: 'The stack failed to come up, with the reason; it can start again.',
    phone: true,
  },
  {
    id: 'start-refused',
    title: 'Start refused',
    description: 'The backend refused the start: the block is back as it was, with why.',
  },
  {
    id: 'helper-gathering',
    title: 'Helper gathering proof',
    description:
      'Started with the session on the agent picked beside Test with me; Open chat goes to its chat.',
    phone: true,
  },
  {
    id: 'helper-not-started',
    title: 'Helper did not start',
    description:
      'The session runs on; the helper says why it did not start, and its chat is a press away.',
    phone: true,
  },
  {
    id: 'helper-stopped',
    title: 'Helper stopped',
    description:
      'Stopped with the session; starting the test again starts it again in the same chat.',
    phone: true,
  },
  {
    id: 'no-data-environment',
    title: 'No data environment',
    description: 'The serve stack names no data environment, and the block says so.',
  },
  {
    id: 'fake-backend',
    title: 'On the project’s fake backend',
    description:
      'The app a person opens is served with its project’s own fake backend: the data line says it is fake, where an App’s does.',
    phone: true,
  },
  {
    id: 'fake-backend-stopped',
    title: 'On the project’s fake backend: stopped',
    description: 'Still says the data was fake once it was stopped.',
    phone: true,
  },
  {
    id: 'app-idle',
    title: 'App build: ready to start',
    description:
      'What the run serves is an App, known before the first start: its data is fake, and there is no agent to pick.',
    phone: true,
  },
  {
    id: 'app-starting',
    title: 'App build: starting',
    description: 'Already says its data is fake while the App is brought up.',
  },
  {
    id: 'app-failed',
    title: 'App build: could not start',
    description: 'Says why, and starts again with no agent to pick.',
    phone: true,
  },
  {
    id: 'app-fixture-refused',
    title: 'App build: its fixture is refused',
    description: 'The fixture the App declares would stop a start: the block says why beforehand.',
  },
  {
    id: 'app-fixtures',
    title: 'App build on fixtures: running',
    description:
      'An App project’s run serves its App on the fixtures it declares: the data line says it is fake, and there is no helper.',
    phone: true,
  },
  {
    id: 'app-fixtures-state',
    title: 'App build on fixtures: in a state',
    description: 'The fixtures are in one of their states, named after the data.',
    phone: true,
  },
  {
    id: 'app-fixtures-stopped',
    title: 'App build on fixtures: stopped',
    description:
      'Still says the data was fake. It starts again with no agent to pick, as an App build has no helper.',
    phone: true,
  },
  {
    id: 'app-no-fixture',
    title: 'App build with no fixture',
    description: 'The App declares no fixture: its data is none, never called fake.',
    phone: true,
  },
]

const sceneStates: SceneState[] = [
  ...STATES.flatMap(({ id, title, description, phone }): SceneState[] => [
    {
      id,
      title,
      description,
      render: () => (
        <Column>
          <Block state={id} />
        </Column>
      ),
    },
    ...(phone
      ? [
          {
            id: `${id}-phone`,
            title: `${title} (phone)`,
            description,
            render: () => (
              <Phone>
                <Block state={id} />
              </Phone>
            ),
          },
        ]
      : []),
  ]),
  {
    id: 'stop-confirm',
    title: 'Stop asks first',
    description: 'Stop opens a confirmation; nothing stops until the person confirms.',
    overlay: true,
    render: () => (
      <Column>
        <Block state="running" confirmingStop />
      </Column>
    ),
  },
]

const testWithMeState = (value: string | null | undefined): TestWithMeState =>
  STATES.find((state) => state.id === value)?.id ?? 'running'

export const TEST_WITH_ME_SCENES: Scene[] = [
  {
    id: 'test-with-me',
    title: 'Test with me',
    component: 'TestWithMePanel',
    group: 'Process',
    description:
      'On a run’s sign-off, under Try it on your phone, and once on a group run’s sign-off: the app served from the work’s branches while the person tests, a helper chat on the agent picked beside the start that gathers what the change wrote, its log’s errors, warnings and the change’s own lines, and the proof, each with its source and data environment. A run of an App project serves its App instead, and says its data is fake, as an app served with its project’s own fake backend does.',
    states: sceneStates,
    controls: [
      {
        id: 'shows',
        label: 'Shows',
        kind: 'choice',
        options: STATES.map(({ id, title }) => ({ id, label: title })),
        default: 'running',
      },
    ],
    play: (values) => (
      <Column>
        <Block state={testWithMeState(values.shows)} />
      </Column>
    ),
  },
]
