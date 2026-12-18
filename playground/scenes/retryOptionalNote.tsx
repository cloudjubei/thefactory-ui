import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  parkNoteCopy,
  parkNoteRequired,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ParkNoteComposer from '../../src/web/compound/process/ParkNoteComposer'
import type { Scene } from '../showcase/types'
import { RETRY_OPTIONAL_NOTE_DRAFT, RETRY_OPTIONAL_NOTE_OFFER } from './retryOptionalNoteFixtures'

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
                    copy={parkNoteCopy('retry', RETRY_OPTIONAL_NOTE_OFFER)}
                    required={parkNoteRequired('retry', RETRY_OPTIONAL_NOTE_OFFER)}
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

export const RETRY_OPTIONAL_NOTE_SCENES: Scene[] = [
  {
    id: 'retry-optional-note',
    title: '“Try again” after a judged stop takes an optional note',
    component: 'ParkNoteComposer',
    group: 'Process',
    description:
      'When a step failed, could not be checked, or used up its loop, “Try again” opens the note composer first. The note is optional: why the step stopped goes to the next attempt either way, fresh or carried on, and a note is added after it as the request. Sent blank, the step simply runs again. The park choice says it takes an optional note (noteOptional), so web and native read the same flag.',
    states: [
      {
        id: 'blank',
        title: 'Blank: Try again still sends',
        description:
          'Nothing typed — “Try again” is enabled and runs the step again with why it stopped.',
        render: () => composer(''),
      },
      {
        id: 'with-note',
        title: 'A note: it goes to the step with why it stopped',
        description: 'The typed note reaches the agent after the stop reasons.',
        render: () => composer(RETRY_OPTIONAL_NOTE_DRAFT),
      },
    ],
  },
]
