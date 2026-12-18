import { useState } from 'react'
import {
  APP_POINTING_DEFAULT_OPTIONS,
  remoteBrowserBarName,
  remoteBrowserBarRecording,
  type AppPointing,
  type AppPointingMode,
} from 'thefactory-ui/headless'
import { AppPointingBar, ChatInput, RemoteBrowserView } from 'thefactory-ui/web'
import type { Scene } from '../showcase/types'
import {
  useBrowserRecordingScene,
  useRecordingSceneCapture,
  type RecordingStep,
} from './browserRecordingFixtures'

const DESKTOP = { width: 1100, height: 700 }
const PHONE = { width: 390, height: 780 }

function Demo({ step, device }: { step: RecordingStep; device: 'desktop' | 'phone' }) {
  const [mode, setMode] = useState<AppPointingMode>('pick')
  const [text, setText] = useState('')
  const { state, store, recordings } = useBrowserRecordingScene(step, device)
  const capture = useRecordingSceneCapture(state)
  const compact = device === 'phone'
  const pointing: AppPointing = {
    source: { kind: 'website', url: state.address, title: state.title },
    name: remoteBrowserBarName(state, state.title || state.address),
    mode,
    onModeChange: setMode,
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: () => {},
    onClose: () => {},
    ...(capture ? { capture } : {}),
    recording: remoteBrowserBarRecording(state, () => void store.startRecording()),
  }
  const bar = <AppPointingBar compact pointing={pointing} onShowChat={() => {}} />
  const composer = (
    <ChatInput
      value={text}
      onChange={setText}
      onSend={() => setText('')}
      clearOnSend
      leftHints={null}
      rightHints={null}
      placeholder="Add a message (optional)…"
      recordings={recordings}
      {...(compact ? {} : { pointing })}
      {...(compact && pointing.recording?.notice
        ? { recordingNotice: pointing.recording.notice }
        : {})}
    />
  )
  const page = (
    <RemoteBrowserView
      state={state}
      store={store}
      compact={compact}
      pointing={{ mode, options: APP_POINTING_DEFAULT_OPTIONS, notes: [] }}
    />
  )
  const size = compact ? PHONE : DESKTOP
  return (
    <div
      className={`flex overflow-hidden border border-(--border-default) shadow-(--shadow-2) ${
        compact ? 'flex-col rounded-[28px]' : 'rounded-[10px]'
      }`}
      style={{ width: size.width, maxWidth: '100%', height: size.height }}
    >
      {compact ? (
        <>
          {page}
          {recordings.length ? composer : bar}
        </>
      ) : (
        <>
          <div className="flex w-[400px] shrink-0 flex-col justify-end border-r border-(--border-subtle) bg-(--surface-base)">
            {composer}
          </div>
          {page}
        </>
      )}
    </div>
  )
}

const STEPS: { step: RecordingStep; title: string; description: string }[] = [
  {
    step: 'idle',
    title: 'Record',
    description:
      'Decision Q1 C: Report an issue’s own red-outlined Record sits beside the modes (beside Close on a phone). The bar takes it from the page it points at, so the composer’s bar beside a wide page shows it too.',
  },
  {
    step: 'recording',
    title: 'Recording, 2:14 of 10:00',
    description:
      'The dark timer chip Report an issue uses floats over the page: the time, the cap over a thin line, and Stop. Record goes; Pick and Mark keep working. It shows the moment Record is pressed.',
  },
  {
    step: 'warning',
    title: 'Recording, last minute',
    description: 'From 9:00 the cap turns amber and counts down: 0:48 left.',
  },
  {
    step: 'capped',
    title: 'Stopped at 10:00',
    description:
      'At the cap it stops by itself and says so on a line of its own under the modes (on a phone, where the composer takes the bar’s place, above the recording row); the video goes into the draft as a recording row named by its first page, with its length and “Video and pages in the message”. Record is back.',
  },
  {
    step: 'stopped',
    title: 'Stopped by Stop',
    description:
      'Stop hides the chip at once; the kept video goes into the draft as a recording row, with the pages visited in its bundle.',
  },
  {
    step: 'local',
    title: 'Allow this local address',
    description:
      'Decision Q6 A: a local address no one allowed shows a bar under the address, in the info colour: one line, Allow this local address and Cancel. The chat stays usable. While it waits the bar names the local address and offers no Record. Allowed once per host; Cancel goes back to the page shown.',
  },
]

/** Part 4 (story 07df64fc): recording the in-app browser, and asking before a local address. */
export const BROWSER_RECORDING_SCENES: Scene[] = [
  {
    id: 'browser-recording',
    title: 'Recording the in-app browser',
    component:
      'RemoteBrowserView · RecordingPill · RemoteBrowserLocalAddressBar · AppPointingBar · ChatInput',
    group: 'Chat',
    wide: true,
    description:
      'Record the in-app browser with Report an issue’s Record and timer chip; the video, with the pages visited, goes into the draft. A local address asks first. Fake browser and fake routes: no backend.',
    states: (['desktop', 'phone'] as const).flatMap((device) =>
      STEPS.map(({ step, title, description }) => ({
        id: device === 'phone' ? `${step}-phone` : step,
        title: device === 'phone' ? `${title}, on a phone` : title,
        description,
        render: () => <Demo step={step} device={device} />,
      })),
    ),
  },
]
