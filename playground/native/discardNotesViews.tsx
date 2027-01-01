import { View } from 'react-native'

import { withDiscardNotes } from '../../src/headless/utils/discardNotes'
import ChangesTab from '../../src/native/compound/chat/signoff/ChangesTab'
import { DISCARD_NOTES_FILES, EDIT_OUT, LINE_LEFT, REMOVED } from '../scenes/discardNotesFixtures'
import type { NativeView } from './views'

const noop = () => {}
const NOTES = { 'line-still-here': [LINE_LEFT], 'edit-taken-out': [EDIT_OUT], removed: [REMOVED] }

export const DISCARD_NOTES_VIEWS: NativeView[] = Object.entries(NOTES).map(([state, notes]) => ({
  id: `discard-notes-${state}`,
  title: `What a discard left behind: ${state}`,
  render: () => {
    const { files, loose } = withDiscardNotes(DISCARD_NOTES_FILES, notes)
    return (
      <View style={{ padding: 12 }}>
        <ChangesTab
          projectId="shop"
          review={undefined}
          files={files}
          loading={false}
          error={undefined}
          onRetry={undefined}
          onOpenGit={undefined}
          discardNotes={{ loose, onAct: noop }}
        />
      </View>
    )
  },
}))
