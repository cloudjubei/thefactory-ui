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
import ParkNoteComposer from '../../src/web/compound/process/ParkNoteComposer'
import type { Scene } from '../showcase/types'
import { RETRY_AFTER_UNCHANGED, RETRY_NOTE_DRAFT } from './retryNoteDetailFixtures'

const noop = () => {}
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** Signed out with no backend: the composer draws only what it is given. */
function composer(initialDraft: string) {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div className="max-w-[720px] bg-(--surface-base) p-4">
                  <ParkNoteComposer
                    copy={parkNoteCopy('retry')}
                    detail={RETRY_AFTER_UNCHANGED}
                    initialDraft={initialDraft}
                    onSend={noop}
                    onCancel={noop}
                  />
                </div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

export const RETRY_NOTE_DETAIL_SCENES: Scene[] = [
  {
    id: 'retry-note-detail',
    title: '“Try again” says where a note sends it',
    component: 'ParkNoteComposer',
    group: 'Process',
    description:
      'After a developer that changed nothing, “Try again” with no note runs the checks again on the code as it is; with a note it goes to the developer instead. The line under the note follows what is typed, so the person sees which one happens before sending. “Run the checks again” is offered beside it for a checks-only rerun.',
    states: [
      {
        id: 'no-note',
        title: 'No note: the checks run again',
        description: 'Blank, the line says the checks run again and how to reach the developer.',
        render: () => composer(''),
      },
      {
        id: 'with-note',
        title: 'A note: it goes to the developer',
        description: 'Once a note is typed, the line says the developer gets it.',
        render: () => composer(RETRY_NOTE_DRAFT),
      },
    ],
  },
]
