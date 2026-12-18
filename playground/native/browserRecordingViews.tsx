import { useState } from 'react'
import { View } from 'react-native'
import {
  APP_POINTING_DEFAULT_OPTIONS,
  remoteBrowserBarName,
  remoteBrowserBarRecording,
  type AppPointingMode,
} from 'thefactory-ui/headless'
import AppPointingBar from '../../src/native/compound/chat/AppPointingBar'
import { RemoteBrowserView } from '../../src/native/compound/remoteBrowser'
import {
  useBrowserRecordingScene,
  useRecordingSceneCapture,
  type RecordingStep,
} from '../scenes/browserRecordingFixtures'
import type { NativeView } from './views'

function RecordingDemo({ step }: { step: RecordingStep }) {
  const [mode, setMode] = useState<AppPointingMode>('pick')
  const { state, store } = useBrowserRecordingScene(step, 'phone')
  const capture = useRecordingSceneCapture(state)
  return (
    <View
      style={{ width: 390, height: 780, maxWidth: '100%', overflow: 'hidden', borderRadius: 28 }}
    >
      <RemoteBrowserView
        state={state}
        store={store}
        pointing={{ mode, options: APP_POINTING_DEFAULT_OPTIONS, notes: [] }}
      />
      <AppPointingBar
        compact
        pointing={{
          source: { kind: 'website', url: state.address, title: state.title },
          name: remoteBrowserBarName(state, state.title || state.address),
          mode,
          onModeChange: setMode,
          options: APP_POINTING_DEFAULT_OPTIONS,
          onOptionsChange: () => {},
          onClose: () => {},
          ...(capture ? { capture } : {}),
          recording: remoteBrowserBarRecording(state, () => void store.startRecording()),
        }}
        onShowChat={() => {}}
      />
    </View>
  )
}

const STEPS: { step: RecordingStep; title: string }[] = [
  { step: 'idle', title: 'Record beside Close' },
  { step: 'recording', title: 'Recording: the timer chip, 2:14 of 10:00' },
  { step: 'warning', title: 'Recording: amber at 9:12, 0:48 left' },
  { step: 'capped', title: 'Stopped at 10:00, said under the title' },
  { step: 'stopped', title: 'Stopped: Record is back' },
  { step: 'local', title: 'Asking before a local address opens' },
]

/** Part 4 (07df64fc): recording the in-app browser and allowing a local address, on the phone. */
export const BROWSER_RECORDING_VIEWS: NativeView[] = STEPS.map(({ step, title }) => ({
  id: `browser-recording-${step}`,
  title: `In-app browser: ${title}`,
  render: () => <RecordingDemo step={step} />,
}))
