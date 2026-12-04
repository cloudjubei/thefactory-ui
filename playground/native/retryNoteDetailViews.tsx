import { View } from 'react-native'
import { parkNoteCopy } from 'thefactory-ui/headless'
import ParkNoteComposer from '../../src/native/compound/process/ParkNoteComposer'
import { RETRY_AFTER_UNCHANGED, RETRY_NOTE_DRAFT } from '../scenes/retryNoteDetailFixtures'
import type { NativeView } from './views'

const noop = () => {}

/** "Try again" whose line follows the note, at `?view=retry-note-detail&state=no-note|with-note`. */
export const RETRY_NOTE_DETAIL_VIEWS: readonly NativeView[] = [
  {
    id: 'retry-note-detail',
    title: '“Try again” says where a note sends it',
    render: (address) => (
      <View style={{ padding: 16, width: 390, maxWidth: '100%' }}>
        <ParkNoteComposer
          copy={parkNoteCopy('retry')}
          detail={RETRY_AFTER_UNCHANGED}
          initialDraft={address.get('state') === 'with-note' ? RETRY_NOTE_DRAFT : ''}
          onSend={noop}
          onCancel={noop}
        />
      </View>
    ),
  },
]
