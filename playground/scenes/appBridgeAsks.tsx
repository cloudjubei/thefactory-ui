import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  AppWorkStartDialog,
  LiveDataTaskSourceFields,
  ModelChip,
  StartWorkDialog,
} from 'thefactory-ui/web'
import {
  sourceToForm,
  type AppWorkStartAsk,
  type LiveDataSourceForm,
  type PendingToolGrant,
} from 'thefactory-ui/headless'
import { TASK_SOURCE } from '../../src/fakeBackend/fixtures/liveData'
import ApprovalPanel from '../../src/web/compound/chat/ApprovalPanel'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
import {
  FAKE_ONE_SHOT_PROCESS,
  FAKE_ONE_SHOT_PROPOSAL,
} from '../../src/fakeBackend/fixtures/processStepRules'
import type { Scene } from '../showcase/types'
import { OnFixtures } from './onFixtures'

const noop = () => {}

const DESCRIPTION = [
  'People decided these official-source revisions in the WarGames app (Official sources view). Carry the decisions out:',
  '- r3: accepted by kevinch on 2026-10-17 — matches the new PDF',
  '- r4: rejected by kevinch on 2026-10-17',
].join('\n')

const WITH_FEATURES: AppWorkStartAsk = {
  id: 1,
  draft: {
    title: 'Official sources: apply r3, reject r4',
    description: DESCRIPTION,
    features: [
      {
        title: 'Apply source revision r3',
        description: 'Read r3 in the revisions file and transcribe what changed, each value cited.',
      },
      {
        title: 'Record rejected source revision r4',
        description: 'Change no data; run `npm run monitor:sources -- --reject-revision=r4`.',
      },
    ],
  },
  progress: {},
  busy: false,
  error: null,
  launching: false,
  waiting: 0,
}

const NO_FEATURES: AppWorkStartAsk = {
  ...WITH_FEATURES,
  draft: {
    title: 'Refresh the bundled source report',
    description: 'Re-run the monitor and commit the report.',
    features: [],
  },
}

const WITH_FILES: AppWorkStartAsk = {
  ...WITH_FEATURES,
  draft: {
    title: 'Official sources: apply r4',
    description: DESCRIPTION,
    features: [
      {
        title: 'Apply source revision r4',
        description: 'Adopt r4, accept it, copy the report and note it — file edits only.',
      },
    ],
    files: [
      '.cache/starcraft-tmg/monitor/latest-source-status.json',
      '.cache/starcraft-tmg/monitor/latest-proposal.json',
      '.cache/starcraft-tmg/monitor/latest-observations.json',
      '.cache/starcraft-tmg/monitor/latest-downloads-manifest.json',
      '.cache/starcraft-tmg/downloads/StarCraft-Protoss-High-Templar_EN.pdf',
      '.cache/starcraft-tmg/downloads/StarCraft-Protoss-Tassadar_EN.pdf',
      '.cache/starcraft-tmg/downloads/StarCraft-Terran-Nova-Terra_EN.pdf',
      '.cache/starcraft-tmg/downloads/StarCraft-Terran-Raven_EN.pdf',
      '.cache/starcraft-tmg/downloads/StarCraft-Zerg-Defiler_EN.pdf',
      '.cache/starcraft-tmg/downloads/StarCraft-Zerg-Zagara_EN.pdf',
    ],
  },
}

const ONE_SHOT: AppWorkStartAsk = {
  ...NO_FEATURES,
  oneShot: {
    name: 'Weekly notes: sum up',
    description: 'Reads the week’s notes and writes one page from them.',
  },
}

const MISSING_FILE: AppWorkStartAsk = {
  ...WITH_FILES,
  error:
    '.cache/starcraft-tmg/downloads/StarCraft-Zerg-Zagara_EN.pdf is not in the project any more.',
}

const FAILED: AppWorkStartAsk = {
  ...WITH_FEATURES,
  progress: { storyId: 's1', featureIds: ['f1', 'f2'] },
  error: 'A run of this story is already open.',
}

function WorkStartDemo({ initial }: { initial: AppWorkStartAsk }) {
  const [ask, setAsk] = useState(initial)
  return (
    <AppWorkStartDialog
      ask={ask}
      onEdit={(draft) => setAsk((a) => ({ ...a, draft }))}
      onStart={noop}
      onCancel={noop}
      onStartOneShot={noop}
      renderModelChip={() => <Chip />}
    />
  )
}

function Chip() {
  return (
    <ModelChip
      editable
      model="claude-sonnet-5-6"
      activeConfig={null}
      recents={[]}
      configs={[]}
      onPick={noop}
      onOpenSettings={noop}
      getPrice={async () => undefined}
      useCli
      onToggleUseCli={noop}
      enabledClis={['claude-code']}
      activeCli="claude-code"
      onPickCli={noop}
      cliModels={[]}
      onPickCliModel={noop}
    />
  )
}

const AGENT_ASK: PendingToolGrant = {
  id: 'one-shot-ask',
  chatRunner: 'cli',
  label: 'startFeatureWork',
  toolName: 'startFeatureWork',
  args: { storyId: 's1', processId: FAKE_ONE_SHOT_PROCESS.id, mode: 'process' },
  detail: {
    tool: 'startFeatureWork',
    args: { storyId: 's1', processId: FAKE_ONE_SHOT_PROCESS.id, mode: 'process' },
  },
  decide: async () => {},
}

function AgentAskDemo() {
  return (
    <OnFixtures routes={{ 'POST /api/v1/processes/preview': () => FAKE_ONE_SHOT_PROPOSAL }}>
      <MemoryRouter>
        <div className="max-w-xl">
          <ApprovalPanel
            grant={AGENT_ASK}
            projectId={FAKE_PROJECT_ID}
            onDecideLater={noop}
            renderModelChip={() => <Chip />}
          />
        </div>
      </MemoryRouter>
    </OnFixtures>
  )
}

function ChoosingDemo() {
  return (
    <StartWorkDialog
      start={{
        target: { projectId: 'wargames', storyId: 's1', featureIds: ['f1', 'f2'] },
        mode: undefined,
        busy: false,
        error: undefined,
        choose: noop,
        launch: async () => {},
        close: noop,
        chatAgent: undefined,
      }}
      chatRunner="cli"
    />
  )
}

function TaskSourceDemo() {
  const [form, setForm] = useState<LiveDataSourceForm>(() => sourceToForm(TASK_SOURCE))
  return (
    <div className="max-w-lg rounded-lg border border-(--border-subtle) bg-(--surface-base) p-4">
      <LiveDataTaskSourceFields
        form={form}
        onChange={(key, value) => setForm((f) => ({ ...f, [key]: value }))}
      />
    </div>
  )
}

export const APP_BRIDGE_ASK_SCENES: Scene[] = [
  {
    id: 'app-work-start',
    title: 'Start work an app asks for',
    component: 'AppWorkStartDialog',
    group: 'Process',
    description:
      'An embedded app’s `overseer:work.start`, confirmed over the App view before anything is made: title, description and features, editable until Start makes the story, and the files that go with it, listed in full. Start then offers the choice every Run offers — a process run (its launch card) or in this chat; closing that choice comes back here. Cancel or X declines. It waits as long as the person takes.',
    states: [
      {
        id: 'features',
        title: 'With features',
        description: 'The app named the features to make.',
        overlay: true,
        render: () => <WorkStartDemo initial={WITH_FEATURES} />,
      },
      {
        id: 'no-features',
        title: 'No features',
        description: 'The app named none, so the work runs as one feature.',
        overlay: true,
        render: () => <WorkStartDemo initial={NO_FEATURES} />,
      },
      {
        id: 'files',
        title: 'With files',
        description:
          'The app hands files over with the work — here a check’s report and the new PDFs, git-ignored. Each path is listed in full; they are kept with the story when Start makes it, so every agent gets exactly these.',
        overlay: true,
        render: () => <WorkStartDemo initial={WITH_FILES} />,
      },
      {
        id: 'file-missing',
        title: 'A file is missing',
        description:
          'Start refused before anything was made: the error names the file. Cancel, or Start again once it is back.',
        overlay: true,
        render: () => <WorkStartDemo initial={MISSING_FILE} />,
      },
      {
        id: 'start-failed',
        title: 'Start failed after the story was made',
        description: 'The fields are locked; Start tries again on the same story.',
        overlay: true,
        render: () => <WorkStartDemo initial={FAILED} />,
      },
      {
        id: 'choosing',
        title: 'Choosing how it runs',
        description:
          'Paired with With features: the story is made, and Start opened the same choice as every Run.',
        overlay: true,
        render: () => <ChoosingDemo />,
      },
    ],
  },
  {
    id: 'one-shot-start',
    title: 'Start a one-shot run',
    component: 'AppWorkStartDialog, ApprovalPanel, OneShotStartCard',
    group: 'Process',
    description:
      'A process marked one-shot starts from one small window: its name, what it does, the model, Start and Not now. No planning, manager, limits or proof. The same window serves an app’s button, a story’s Run and an agent’s ask.',
    states: [
      {
        id: 'app',
        title: 'From an app’s button',
        description: 'The story is made only on Start.',
        overlay: true,
        render: () => <WorkStartDemo initial={ONE_SHOT} />,
      },
      {
        id: 'failed',
        title: 'The start failed',
        description: 'Why is said in the window; Start tries again.',
        overlay: true,
        render: () => (
          <WorkStartDemo initial={{ ...ONE_SHOT, error: 'Sign in to Claude first.' }} />
        ),
      },
      {
        id: 'agent',
        title: 'An agent asks',
        description:
          'In the chat, on the real launch card: a one-shot process’s proposal makes it the small window.',
        render: () => <AgentAskDemo />,
      },
    ],
  },
  {
    id: 'live-data-task-source',
    title: 'Edit a task source',
    component: 'LiveDataTaskSourceFields',
    group: 'Primitives',
    description:
      'The Live data edit form for a source a project declares in its package.json: name and script read-only, only freshness and auto-update editable.',
    states: [
      {
        id: 'schedule',
        title: 'Schedule only',
        render: () => <TaskSourceDemo />,
      },
    ],
  },
]
