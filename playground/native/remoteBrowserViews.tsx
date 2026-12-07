import { useState } from 'react'
import { Text, View } from 'react-native'
import { REMOTE_BROWSER_TEXT } from 'thefactory-ui/headless'
import ChatInput from '../../src/native/compound/chat/ChatInput'
import {
  RemoteBrowserBeside,
  RemoteBrowserButton,
  RemoteBrowserNotes,
  RemoteBrowserView,
} from '../../src/native/compound/remoteBrowser'
import {
  BROWSER_PROJECT,
  useRemoteBrowserScene,
  type BrowserSceneProps,
  type BrowserStep,
} from '../scenes/remoteBrowserFixtures'
import type { NativeView } from './views'

function Demo(props: BrowserSceneProps) {
  const { state, store } = useRemoteBrowserScene(props)
  const [text, setText] = useState('')
  return (
    <View
      style={{ width: 390, height: 780, maxWidth: '100%', overflow: 'hidden', borderRadius: 28 }}
    >
      <RemoteBrowserBeside
        chatTitle="Pricing page review"
        chatMeta={REMOTE_BROWSER_TEXT.messages(props.shared ? 3 : 2)}
        browser={<RemoteBrowserView state={state} store={store} />}
        chat={
          <>
            <RemoteBrowserNotes
              projectId={BROWSER_PROJECT}
              notes={state.notes}
              onEdit={(id, comment) => store.editNote(id, comment)}
              onRemove={(id) => store.removeNote(id)}
            />
            <ChatInput value={text} onChange={setText} onSend={() => setText('')} clearOnSend />
          </>
        }
      />
    </View>
  )
}

function Closed({ shared }: { shared: boolean }) {
  const [text, setText] = useState('')
  return (
    <View
      style={{ width: 390, height: 520, maxWidth: '100%', overflow: 'hidden', borderRadius: 28 }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: '600' }}>Pricing page review</Text>
        <RemoteBrowserButton open={false} onToggle={() => {}} agentShares={shared} />
      </View>
      <View style={{ flex: 1 }} />
      <ChatInput value={text} onChange={setText} onSend={() => setText('')} clearOnSend />
    </View>
  )
}

const STEPS: { id: string; title: string; props: Omit<BrowserSceneProps, 'device'> }[] = [
  { id: 'live', title: 'Browsing', props: {} },
  { id: 'loading', title: 'Loading', props: { silent: true } },
  { id: 'pick', title: 'Pick an element', props: { step: 'pick' as BrowserStep } },
  { id: 'mark', title: 'Mark an area', props: { step: 'mark' as BrowserStep } },
  { id: 'notes', title: 'Notes staged', props: { step: 'notes' as BrowserStep } },
  { id: 'shared', title: 'The agent shares its browser', props: { shared: true } },
  { id: 'lost', title: 'Reconnecting', props: { step: 'lost' as BrowserStep } },
  { id: 'ended', title: 'Browser closed', props: { step: 'ended' as BrowserStep } },
  {
    id: 'shown-elsewhere',
    title: 'The agent shows a note on its page in another project',
    props: { elsewhere: true },
  },
]

export const REMOTE_BROWSER_VIEWS: NativeView[] = [
  {
    id: 'remote-browser-closed',
    title: 'Browser beside the chat: where a chat opens it',
    render: () => <Closed shared={false} />,
  },
  {
    id: 'remote-browser-closed-shared',
    title: 'Browser beside the chat: the agent shares one, not showing yet',
    render: () => <Closed shared />,
  },
  ...STEPS.map((step) => ({
    id: `remote-browser-${step.id}`,
    title: `Browser beside the chat: ${step.title}`,
    render: () => <Demo device="phone" {...step.props} />,
  })),
]
