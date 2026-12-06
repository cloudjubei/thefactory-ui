import { useState } from 'react'
import { ChatInput, ScreenshotAnnotationPanel } from 'thefactory-ui/web'
import { useScreenshotAnnotation } from 'thefactory-ui/headless'
import type { Scene } from '../showcase/types'
import {
  SCREENSHOT_CASES,
  useScreenshotScene,
  webScreenshotFile,
  type ScreenshotAnnotationCase,
} from './screenshotAnnotationFixtures'

function Demo({ state }: { state: ScreenshotAnnotationCase }) {
  const { screenshot, appNotes, setAppNotes, released } = useScreenshotScene(
    state,
    webScreenshotFile,
  )
  const view = useScreenshotAnnotation(screenshot, () => appNotes.map((note) => note.id))
  const [text, setText] = useState('')
  const [sent, setSent] = useState('')
  return (
    <div style={{ width: 560, maxWidth: '100%' }}>
      {view ? (
        <div className="p-2">
          <ScreenshotAnnotationPanel view={view} />
        </div>
      ) : null}
      <ChatInput
        value={text}
        onChange={setText}
        appNotes={appNotes}
        onChangeAppNotes={setAppNotes}
        onSend={(_, __, meta) => setSent(JSON.stringify(meta?.appNotes ?? []))}
        clearOnSend
        leftHints={null}
        rightHints={null}
      />
      {released.length ? (
        <p className="p-2 text-xs text-(--text-secondary)" aria-label="Released captures">
          Released: {released.join(', ')}
        </p>
      ) : null}
      {sent ? (
        <pre
          className="whitespace-pre-wrap break-all p-2 text-xs"
          aria-label="Sent structured context"
        >
          {sent}
        </pre>
      ) : null}
    </div>
  )
}

export const SCREENSHOT_ANNOTATION_SCENES: Scene[] = [
  {
    id: 'screenshot-annotation',
    title: 'Capture the app, crop and comment',
    component: 'ScreenshotAnnotationPanel',
    group: 'Chat',
    description:
      'The panel the App tab captures with: the host supplies a capture adapter; the shared draft holds the frozen image for the launching chat. Nothing is sent until the person sends the message. In a chat, Capture is a tool of the pointing bar (Point at things from a chat).',
    states: SCREENSHOT_CASES.map(({ id, title }) => ({
      id,
      title,
      render: () => <Demo state={id} />,
    })),
  },
]
