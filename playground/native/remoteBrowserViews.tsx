import { useState } from 'react'
import { Text, View } from 'react-native'
import { REMOTE_BROWSER_TEXT } from 'thefactory-ui/headless'
import ChatInput from '../../src/native/compound/chat/ChatInput'
import {
  AgentPageBand,
  RemoteBrowserBeside,
  RemoteBrowserButton,
  RemoteBrowserNotes,
  RemoteBrowserView,
} from '../../src/native/compound/remoteBrowser'
import {
  AGENT_BROWSER,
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
        chatMeta={REMOTE_BROWSER_TEXT.messages(props.shared || props.agent ? 3 : 2)}
        browser={
          <RemoteBrowserView
            state={state}
            store={store}
            agentDriving={!!(props.shared || props.agent)}
          />
        }
        chat={
          <>
            <RemoteBrowserNotes
              projectId={BROWSER_PROJECT}
              notes={state.notes}
              onEdit={(id, comment) => store.editNote(id, comment)}
              onRemove={(id) => store.removeNote(id)}
            />
            <ChatInput
              {...(props.shared || props.agent
                ? {
                    agentBand: (
                      <AgentPageBand working page={AGENT_BROWSER} activity={state.agentActivity} />
                    ),
                  }
                : {})}
              value={text}
              onChange={setText}
              onSend={() => setText('')}
              clearOnSend
            />
          </>
        }
      />
    </View>
  )
}

function Closed({ agent: initialAgent }: { agent: 'none' | 'working' | 'open' | 'closed' }) {
  const [text, setText] = useState('')
  const [agent, setAgent] = useState(initialAgent)
  const shared = agent === 'working' || agent === 'open'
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
      <ChatInput
        {...(shared
          ? {
              agentBand: (
                <AgentPageBand
                  working={agent === 'working'}
                  page={AGENT_BROWSER}
                  activity={{
                    sessionId: AGENT_BROWSER.sessionId,
                    action: 'reading',
                    phase: 'start',
                  }}
                  onWatch={() => {}}
                  onClose={() => setAgent('closed')}
                />
              ),
            }
          : {})}
        value={text}
        onChange={setText}
        onSend={() => setText('')}
        clearOnSend
      />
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
  { id: 'agent-reading', title: 'Watching the agent read', props: { agent: 'reading' } },
  { id: 'agent-picking', title: 'Watching the agent pick', props: { agent: 'picking' } },
  { id: 'agent-marking', title: 'Watching the agent mark an area', props: { agent: 'marking' } },
  { id: 'agent-scrolling', title: 'Watching the agent scroll', props: { agent: 'scrolling' } },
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
    render: () => <Closed agent="none" />,
  },
  {
    id: 'remote-browser-closed-shared',
    title: 'Browser beside the chat: the agent shares one, not showing yet',
    render: () => <Closed agent="working" />,
  },
  {
    id: 'remote-browser-closed-agent-open',
    title: 'Browser beside the chat: the agent is done, its page still open (Watch, Close)',
    render: () => <Closed agent="open" />,
  },
  {
    id: 'remote-browser-closed-agent-closed',
    title: 'Browser beside the chat: the agent’s page closed, no band',
    render: () => <Closed agent="closed" />,
  },
  ...STEPS.map((step) => ({
    id: `remote-browser-${step.id}`,
    title: `Browser beside the chat: ${step.title}`,
    render: () => <Demo device="phone" {...step.props} />,
  })),
]
