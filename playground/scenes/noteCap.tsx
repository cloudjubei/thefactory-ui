import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  parkNoteCopy,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import ParkNoteComposer from '../../src/web/compound/process/ParkNoteComposer'
import { ParkBlock } from '../../src/web/compound/process/ProcessPipeline'
import RunNeedsYouCard from '../../src/web/compound/process/RunNeedsYouCard'
import type { Scene } from '../showcase/types'
import { RAISE_RUN } from './handFinishFixtures'
import { NEAR_CAP_NOTE, OVER_CAP_MANAGER, OVER_CAP_NOTE } from './noteCapFixtures'

const noop = () => {}
const handedOn = async () => true
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** Signed out with no backend: each state draws only what it is given. */
function frame(children: ReactNode): ReactNode {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div className="flex max-w-[760px] flex-col gap-3 bg-(--surface-base) p-4">
                  {children}
                </div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

function ReadyAnswerOverCap() {
  const step = RAISE_RUN.plan.steps.find((s) => s.id === RAISE_RUN.park?.stepId)?.name ?? ''
  return (
    <RunNeedsYouCard
      tone="on_hold"
      where={<ToneBadge tone="on_hold">{step}</ToneBadge>}
      onAskManager={noop}
    >
      <ParkBlock
        run={RAISE_RUN}
        managerLine={undefined}
        manager={OVER_CAP_MANAGER}
        embedded
        onChoose={noop}
        onChangeProof={noop}
        onAnswerRequest={noop}
        onDelegate={handedOn}
        onDrill={noop}
      />
    </RunNeedsYouCard>
  )
}

export const NOTE_CAP_SCENES: Scene[] = [
  {
    id: 'over-cap-answer',
    title: 'A note past the cap is held back',
    component: 'ParkAnswers · ParkNoteComposer · NoteLimit',
    group: 'Process',
    description:
      'Every note a run takes is capped at 2000 characters, one cap shared with the backend and its agents. Near the cap a note field counts; past it the count turns red, says why, and Send stays off until the note is shortened. Nothing is ever cut short on its way out — the same on web, desktop and mobile.',
    states: [
      {
        id: 'ready-answer',
        title: 'The manager’s ready answer, written too long',
        description:
          'Its brief came pre-filled 2140 characters long: “2140 / 2000 · Too long to send” in red under it, Send off. “Edit first” opens the brief to shorten it.',
        render: () => frame(<ReadyAnswerOverCap />),
      },
      {
        id: 'note-over',
        title: 'A note typed past the cap',
        description:
          'The note composer with a note past the cap: the red count and why beside Cancel, and the send button off.',
        render: () =>
          frame(
            <ParkNoteComposer
              copy={parkNoteCopy('retry')}
              initialDraft={OVER_CAP_NOTE}
              onSend={noop}
              onCancel={noop}
            />,
          ),
      },
      {
        id: 'note-near',
        title: 'A note near the cap',
        description:
          'Within the cap but near it: a quiet “1920 / 2000” count, and the send button on.',
        render: () =>
          frame(
            <ParkNoteComposer
              copy={parkNoteCopy('retry')}
              initialDraft={NEAR_CAP_NOTE}
              onSend={noop}
              onCancel={noop}
            />,
          ),
      },
    ],
  },
]
