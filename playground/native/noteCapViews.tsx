import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { processRunParkChoices } from 'thefactory-tools/utils'
import {
  isResumeParkChoice,
  parkNoteCopy,
  processAnswerNoteReach,
  processParkAnswersView,
} from 'thefactory-ui/headless'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import ParkNoteComposer from '../../src/native/compound/process/ParkNoteComposer'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { RAISE_RUN } from '../scenes/handFinishFixtures'
import { NEAR_CAP_NOTE, OVER_CAP_MANAGER, OVER_CAP_NOTE } from '../scenes/noteCapFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 12 }}>{children}</View>
    </ScrollView>
  )
}

function ReadyAnswerOverCap() {
  const { theme } = useNativeTheme()
  const choices = processRunParkChoices(RAISE_RUN).filter(isResumeParkChoice)
  const answers = processParkAnswersView(
    choices,
    OVER_CAP_MANAGER,
    {},
    processAnswerNoteReach(RAISE_RUN),
  )
  return (
    <Phone>
      <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
        {RAISE_RUN.park?.message}
      </Text>
      <ParkAnswers view={answers} busy={false} onSend={noop} onAddNote={noop} />
    </Phone>
  )
}

/**
 * A note past the shared cap on mobile, at `?view=over-cap-answer&state=…`, the
 * same states as the web scene: `ready-answer` (the default), `note-over`, `note-near`.
 */
export const NOTE_CAP_VIEWS: readonly NativeView[] = [
  {
    id: 'over-cap-answer',
    title: 'A note past the cap is held back',
    render: (address) => {
      const state = address.get('state')
      if (state === 'note-over' || state === 'note-near') {
        return (
          <Phone>
            <ParkNoteComposer
              copy={parkNoteCopy('retry')}
              initialDraft={state === 'note-over' ? OVER_CAP_NOTE : NEAR_CAP_NOTE}
              onSend={noop}
              onCancel={noop}
            />
          </Phone>
        )
      }
      return <ReadyAnswerOverCap />
    },
  },
]
