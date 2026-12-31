import { useEffect, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { processLaunchDrafts, processRunLaunchGrant, useProjects } from 'thefactory-ui/headless'
import ProcessRunLaunchPanel from '../../src/native/compound/chat/ProcessRunLaunchPanel'
import ProcessesView from '../../src/native/screens/ProcessesView'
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
import { Click } from '../scenes/clickOnce'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import type { NativeView } from './views'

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

type LibraryState = { selected: string; edit?: boolean }

function Library({ selected, edit = false }: LibraryState) {
  return (
    <OnFixtures routes={ROUTES}>
      <View style={{ flex: 1, width: 390, maxWidth: '100%' }}>
        <InProject>
          <Click label={edit ? 'Edit' : undefined}>
            <ProcessesView selectedProcessId={selected} />
          </Click>
        </InProject>
      </View>
    </OnFixtures>
  )
}

type LaunchState = { processId: string; asked: Record<string, unknown> }

function Launch({ state, processId, asked }: LaunchState & { state: string }) {
  const key = `native-step-rules-${state}`
  useEffect(() => () => processLaunchDrafts.clear(key), [key])
  return (
    <OnFixtures routes={ROUTES}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ width: 390, maxWidth: '100%' }}>
          <ProcessRunLaunchPanel
            grant={processRunLaunchGrant({
              processId,
              chatRunner: 'cli',
              agent: { inputValues: asked },
              onLaunch: async () => {},
              onCancel: noop,
            })}
            scope={{ kind: 'project', projectId: FAKE_PROJECT_ID }}
            launchKey={key}
            onDecideLater={noop}
          />
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

const CHECKS_STATES: Record<string, LibraryState> = {
  view: { selected: FAKE_CHECKS_PICKS_PROCESS.id },
  'edit-default': { selected: FAKE_CHECKS_PICK_PROCESSES.default.id, edit: true },
  'edit-plus': { selected: FAKE_CHECKS_PICK_PROCESSES.plus.id, edit: true },
  'edit-without': { selected: FAKE_CHECKS_PICK_PROCESSES.without.id, edit: true },
  'edit-only': { selected: FAKE_CHECKS_PICK_PROCESSES.only.id, edit: true },
  'edit-unknown': { selected: FAKE_CHECKS_PICK_PROCESSES.unknown.id, edit: true },
}

const FROM_INPUT_STATES: Record<string, LibraryState | LaunchState> = {
  view: { selected: FAKE_REPEAT_PROCESS.id },
  edit: { selected: FAKE_REPEAT_PROCESS.id, edit: true },
  'edit-fixed': { selected: FAKE_REPEAT_FIXED_PROCESS.id, edit: true },
  launch: { processId: FAKE_REPEAT_PROCESS.id, asked: {} },
  'launch-picked': { processId: FAKE_REPEAT_PROCESS.id, asked: { process: 'check-a-flow' } },
}

const SPEND_CAP_STATES: Record<string, LibraryState | LaunchState> = {
  view: { selected: FAKE_CAPPED_PROCESS.id },
  'edit-with-cap': { selected: FAKE_CAPPED_PROCESS.id, edit: true },
  'edit-no-cap': { selected: FAKE_SMALL_LOOP_PROCESS.id, edit: true },
  'large-loop-no-cap': { selected: FAKE_UNCAPPED_PROCESS.id, edit: true },
  'launch-prefilled': {
    processId: FAKE_CAPPED_PROCESS.id,
    asked: { area: 'The settings screens' },
  },
}

const ONE_SHOT_STATES: Record<string, LibraryState> = {
  view: { selected: FAKE_ONE_SHOT_PROCESS.id },
  'edit-on': { selected: FAKE_ONE_SHOT_PROCESS.id, edit: true },
  'edit-off': { selected: FAKE_SMALL_LOOP_PROCESS.id, edit: true },
}

function Shown({
  states,
  state,
}: {
  states: Record<string, LibraryState | LaunchState>
  state: string
}) {
  const shown = states[state] ?? states.view!
  return 'processId' in shown ? <Launch state={state} {...shown} /> : <Library {...shown} />
}

/**
 * A process's step rules on a phone, by the web scenes' ids and states: a
 * checks step's pick (`?view=process-checks-pick`), a step that runs the
 * process a launch names (`?view=process-from-input`) and a process's spend
 * cap and loop limits (`?view=process-spend-cap`), each `&state=` as on web.
 */
export const PROCESS_STEP_RULES_VIEWS: NativeView[] = [
  {
    id: 'process-checks-pick',
    title: 'Processes: a checks step picks its checks',
    render: (address) => <Shown states={CHECKS_STATES} state={address.get('state') ?? 'view'} />,
  },
  {
    id: 'process-from-input',
    title: 'Processes: a step runs the process a launch names',
    render: (address) => (
      <Shown states={FROM_INPUT_STATES} state={address.get('state') ?? 'view'} />
    ),
  },
  {
    id: 'process-spend-cap',
    title: 'Processes: spend cap and loop limits',
    render: (address) => <Shown states={SPEND_CAP_STATES} state={address.get('state') ?? 'view'} />,
  },
  {
    id: 'process-one-shot',
    title: 'Processes: one-shot',
    render: (address) => <Shown states={ONE_SHOT_STATES} state={address.get('state') ?? 'view'} />,
  },
]
