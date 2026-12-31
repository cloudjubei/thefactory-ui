import { View } from 'react-native'
import AppWorkStartSheet from '../../src/native/compound/AppWorkStartSheet'
import { Button } from '../../src/native/primitives/Button'
import { FAKE_ONE_SHOT_PROCESS } from '../../src/fakeBackend/fixtures/processStepRules'
import type { NativeView } from './views'

const noop = () => {}

/** The small start window on a phone (`?view=one-shot-start`). */
export const ONE_SHOT_START_VIEWS: NativeView[] = [
  {
    id: 'one-shot-start',
    title: 'Start a one-shot run',
    render: () => (
      <View style={{ flex: 1, width: 390, maxWidth: '100%' }}>
        <AppWorkStartSheet
          ask={{
            id: 1,
            draft: {
              title: 'This week’s notes',
              description: '',
              features: [],
              processId: FAKE_ONE_SHOT_PROCESS.id,
            },
            progress: {},
            busy: false,
            error: null,
            launching: false,
            waiting: 0,
            oneShot: {
              name: FAKE_ONE_SHOT_PROCESS.name,
              description: FAKE_ONE_SHOT_PROCESS.description!,
            },
          }}
          onEdit={noop}
          onStart={noop}
          onCancel={noop}
          onStartOneShot={noop}
          renderModelChip={() => (
            <Button size="sm" variant="secondary" onPress={noop}>
              Claude sonnet
            </Button>
          )}
        />
      </View>
    ),
  },
]
