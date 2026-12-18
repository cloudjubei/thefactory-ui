import { View } from 'react-native'
import { parkNoteCopy, parkNoteRequired } from 'thefactory-ui/headless'
import ParkNoteComposer from '../../src/native/compound/process/ParkNoteComposer'
import {
  RETRY_OPTIONAL_NOTE_DRAFT,
  RETRY_OPTIONAL_NOTE_OFFER,
} from '../scenes/retryOptionalNoteFixtures'
import type { NativeView } from './views'

const noop = () => {}

/** "Try again" after a judged stop, its note optional, at `?view=retry-optional-note&state=blank|with-note`. */
export const RETRY_OPTIONAL_NOTE_VIEWS: readonly NativeView[] = [
  {
    id: 'retry-optional-note',
    title: '“Try again” after a judged stop takes an optional note',
    render: (address) => (
      <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
        <ParkNoteComposer
          copy={parkNoteCopy('retry', RETRY_OPTIONAL_NOTE_OFFER)}
          required={parkNoteRequired('retry', RETRY_OPTIONAL_NOTE_OFFER)}
          initialDraft={address.get('state') === 'with-note' ? RETRY_OPTIONAL_NOTE_DRAFT : ''}
          onSend={noop}
          onCancel={noop}
        />
      </View>
    ),
  },
]
