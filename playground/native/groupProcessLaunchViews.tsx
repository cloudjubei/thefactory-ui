import { useEffect, useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  processLaunchDrafts,
  processLaunchStarts,
  processRunLaunchGrant,
} from 'thefactory-ui/headless'
import { ModelChip } from '../../src/native/compound/ModelChip'
import ProcessRunLaunchPanel from '../../src/native/compound/chat/ProcessRunLaunchPanel'
import ProcessGroupRunsView from '../../src/native/screens/ProcessGroupRunsView'
import {
  FAKE_GROUP_FIX_PROCESS,
  FAKE_GROUP_LAUNCH_PROCESSES,
  FAKE_GROUP_LAUNCH_VALUES,
  FAKE_GROUP_LEGS_PROCESS,
  FAKE_GROUP_SURVEY_PROCESS,
  fakeGroupLaunchForm,
  type FakeProcessLaunchBody,
} from '../../src/fakeBackend/fixtures/groupProcessLaunch'
import { FAKE_GROUP_STORIES } from '../../src/fakeBackend/fixtures/account'
import { FAKE_GROUP_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  FAKE_REVIEW_RUN,
  fakeProcessRunsMatching,
} from '../../src/fakeBackend/fixtures/processRuns'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}

const ROUTES: FixtureRoutes = {
  '/api/v1/processes': () => FAKE_GROUP_LAUNCH_PROCESSES,
  '/api/v1/process-group-runs': () => [],
  '/api/v1/groups/{groupId}/group-stories': () => FAKE_GROUP_STORIES,
  'POST /api/v1/process-runs/preview': (_, __, body) =>
    fakeGroupLaunchForm(body as FakeProcessLaunchBody),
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

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%' }}>{children}</View>
    </ScrollView>
  )
}

type RowsState = 'idle' | 'starting' | 'refused'

function Rows({ state }: { state: RowsState }) {
  const groupId = state === 'idle' ? FAKE_GROUP_ID : `${FAKE_GROUP_ID}-${state}`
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
  return (
    <OnFixtures routes={ROUTES}>
      <View style={{ width: 390, maxWidth: '100%', height: 520 }}>
        <ProcessGroupRunsView groupId={groupId} onSelectGroupRun={noop} onStartRun={noop} />
      </View>
    </OnFixtures>
  )
}

const OWN_RUN_ROUTES: FixtureRoutes = {
  ...ROUTES,
  '/api/v1/process-runs': (_, query) => fakeProcessRunsMatching(query, [FAKE_REVIEW_RUN]),
}

/** A group that owns a run itself: a ticket's review, listed above its group runs. */
function OwnRuns() {
  return (
    <OnFixtures routes={OWN_RUN_ROUTES}>
      <View style={{ width: 390, maxWidth: '100%', height: 520 }}>
        <ProcessGroupRunsView groupId={FAKE_GROUP_ID} onSelectGroupRun={noop} onSelectRun={noop} />
      </View>
    </OnFixtures>
  )
}

function Form({ processId }: { processId: string }) {
  const key = `native-group-launch:${processId}`
  useEffect(() => () => processLaunchDrafts.clear(key), [key])
  return (
    <OnFixtures routes={ROUTES}>
      <Phone>
        <ProcessRunLaunchPanel
          grant={processRunLaunchGrant({
            processId,
            chatRunner: 'api',
            agent: { inputValues: FAKE_GROUP_LAUNCH_VALUES },
            onLaunch: async () => {},
            onCancel: noop,
          })}
          scope={{ kind: 'group', groupId: FAKE_GROUP_ID }}
          launchKey={key}
          renderModelChip={() => <AgentChip />}
        />
      </Phone>
    </OnFixtures>
  )
}

/** A group's launches on a phone, each at its address. */
export const GROUP_PROCESS_LAUNCH_VIEWS: NativeView[] = [
  {
    id: 'group-launch-rows',
    title: 'Group: start a run',
    render: (address) => {
      const state = address.get('state')
      return <Rows state={state === 'starting' || state === 'refused' ? state : 'idle'} />
    },
  },
  {
    id: 'group-own-runs',
    title: 'Group: runs the group owns',
    render: () => <OwnRuns />,
  },
  {
    id: 'group-launch-form',
    title: 'Group: start a run, form',
    render: (address) => (
      <Form
        processId={
          address.get('state') === 'cannot-run'
            ? FAKE_GROUP_FIX_PROCESS.id
            : address.get('state') === 'legs'
              ? FAKE_GROUP_LEGS_PROCESS.id
              : FAKE_GROUP_SURVEY_PROCESS.id
        }
      />
    ),
  },
]
