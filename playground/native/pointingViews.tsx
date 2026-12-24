import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useAppPointing } from '../../src/headless/hooks/useAppPointing'
import { agentAppNotesOf } from '../../src/headless/utils/appNotes'
import { agentPageCaption } from '../../src/headless/utils/remoteBrowserAgent'
import type { AppNote, AppPointingProject } from '../../src/headless/utils/appNotesTypes'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
import ProjectAppView from '../../src/native/compound/ProjectAppView'
import AppPointingBar from '../../src/native/compound/chat/AppPointingBar'
import ChatInput from '../../src/native/compound/chat/ChatInput'
import MessageRow from '../../src/native/compound/chat/MessageRow'
import PageBesideChat from '../../src/native/compound/chat/PageBesideChat'
import AgentPageBand from '../../src/native/compound/remoteBrowser/AgentPageBand'
import RemoteBrowserView from '../../src/native/compound/remoteBrowser/RemoteBrowserView'
import {
  ACME_APP,
  ACME_CAPTURE_CROP,
  ACME_CAPTURE_PATH,
  ACME_PAGE_SIZE,
  ACME_THINGS,
  APP_SOURCE,
  POINTING_CONTEXT,
  POINTING_PROJECT,
  acmeCropPicture,
  acmePicture,
  agentNote,
  agentNoteSocket,
  appNote,
  captureNote,
  sceneCaptureHost,
  tallNote,
  tallPicture,
  TALL_PICTURE_PATH,
  useCaptureStep,
  type CaptureStep,
} from '../scenes/pointingFixtures'
import {
  AGENT_BROWSER,
  agentStep,
  BROWSER_VIEWPORT,
  useRemoteBrowserScene,
} from '../scenes/remoteBrowserFixtures'
import type { NativeAttachmentImages } from '../../src/native/compound/chat/chatNativeTypes'
import { WebViewFixture } from './stubs/webview'
import { busyInterval } from '../scenes/pageBusy'
import type { NativeView } from './views'

const LIVE = [agentNote('upgrade', 'Filled now. Does this read as the main button?', 'phone')]

const OPENING: ChatMessageLike = {
  id: 'a1',
  role: 'assistant',
  content: 'I’ve updated the billing page. Point at anything that still looks off.',
}

const NOTES = [
  appNote('upgrade', 'Make it the main button, filled.', 'phone'),
  appNote('team', '', 'phone'),
]

const SENT: ChatMessageLike[] = [
  { id: 'u1', role: 'user', content: 'These two, please.', appNotes: NOTES },
  {
    id: 'a2',
    role: 'assistant',
    content: 'Done. One more: this heading sits too close to the line under it.',
    appNotes: [agentNote('heading', 'Too close to the line under it.', 'phone')],
  },
]

function Thing({
  id,
  children,
  post,
}: {
  id: string
  children: ReactNode
  post: (m: unknown) => void
}) {
  const thing = ACME_THINGS[id]!
  const box = thing.box.phone
  return (
    <Pressable
      accessibilityLabel={`Pick ${id}`}
      onPress={() =>
        post({
          type: 'overseer:pick.selected',
          payload: {
            selector: `[data-pick="${id}"]`,
            outerHtml: thing.markup,
            rect: box,
          },
        })
      }
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.width,
        height: box.height,
      }}
    >
      {children}
    </Pressable>
  )
}

const billingSurface = (_active: boolean, post: (message: unknown) => void) => (
  <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
    <View
      style={{
        height: 48,
        justifyContent: 'center',
        paddingHorizontal: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
      }}
    >
      <Text style={{ fontWeight: '700' }}>Acme</Text>
    </View>
    <Thing id="heading" post={post}>
      <Text style={{ fontSize: 26, fontWeight: '700' }}>Billing</Text>
    </Thing>
    <Thing id="renew" post={post}>
      <Text style={{ color: '#374151' }}>Renews November 20 · Team plan</Text>
    </Thing>
    <Thing id="upgrade" post={post}>
      <View
        style={{
          flex: 1,
          borderWidth: 1,
          borderColor: '#9ca3af',
          borderRadius: 6,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f9fafb',
        }}
      >
        <Text>Upgrade</Text>
      </View>
    </Thing>
    <Thing id="team" post={post}>
      <View
        style={{ flex: 1, borderWidth: 1, borderColor: '#f97316', borderRadius: 10, padding: 14 }}
      >
        <Text style={{ fontWeight: '600' }}>Team</Text>
        <Text style={{ fontSize: 22, fontWeight: '700' }}>$24</Text>
        <Text style={{ fontSize: 13, color: '#4b5563' }}>10 projects · Shared boards</Text>
      </View>
    </Thing>
    <View
      style={{
        position: 'absolute',
        left: 20,
        top: 364,
        width: 300,
        height: 130,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 10,
        padding: 14,
      }}
    >
      <Text style={{ fontWeight: '600' }}>Business</Text>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>$79</Text>
      <Text style={{ fontSize: 13, color: '#4b5563' }}>Unlimited · SSO</Text>
    </View>
  </View>
)

/** A picture as a native capture holds it, by a base64 address the web build of native can load. */
const pictureFile = (svg: string, name: string) => ({
  name,
  size: svg.length,
  uri: `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`,
})

const CAPTURE_IMAGES: NativeAttachmentImages = {
  sourceOf: (path) =>
    path === ACME_CAPTURE_PATH
      ? pictureFile(acmeCropPicture('phone'), 'crop.svg')
      : path === TALL_PICTURE_PATH
        ? pictureFile(tallPicture(), 'dashboard.svg')
        : undefined,
}

const TALL = tallNote('Readable even in the row: the heading and the first panel.')

const PHONE_CAPTURE = captureNote('Make the renewal date bolder and the button filled.', 'phone')

const GROUP_PROJECTS: AppPointingProject[] = [
  { id: 'acme-web', title: 'Acme Web', hasApp: true },
  { id: 'acme-api', title: 'Acme API', hasApp: false },
  { id: 'acme-admin', title: 'Acme Admin', hasApp: true },
]

/** Presses the controls a view opens with, by their labels in order, once each is drawn: the first in the view, the rest in the sheet it opens. */
function usePresses(labels: readonly string[]) {
  const root = useRef<View>(null)
  useEffect(() => {
    if (labels.length === 0) return
    let step = 0
    return busyInterval(() => {
      const label = labels[step]
      const host = root.current as unknown as HTMLElement | null
      const found = (step === 0 ? host : document)?.querySelector<HTMLElement>(
        `[aria-label="${label}"]`,
      )
      if (!found) return false
      found.click()
      step += 1
      return step >= labels.length
    }, 60)
  }, [labels])
  return root
}

const NO_PRESSES: readonly string[] = []

function Phone({
  notes: initialNotes = NOTES,
  messages = [],
  chatShown: initialChatShown = false,
  closed = false,
  live,
  projects,
  presses = NO_PRESSES,
  agentShares = false,
  agentDrives = false,
  agentIdle = false,
  capture,
}: {
  notes?: AppNote[]
  messages?: ChatMessageLike[]
  chatShown?: boolean
  closed?: boolean
  /** Notes the agent makes while it works, pushed by the socket before its reply. */
  live?: AppNote[]
  /** A group chat: its projects, asked for from the + menu. */
  projects?: AppPointingProject[]
  /** Controls pressed as the view opens, by label. */
  presses?: readonly string[]
  /** The agent uses a page of its own, not shown: its band with Watch. */
  agentShares?: boolean
  /** The page shown is the agent’s, the agent picking on it: Hide on the bar. */
  agentDrives?: boolean
  /** The agent is done driving for now with its page still open: the quiet band with Close, or the bar named The agent's page. */
  agentIdle?: boolean
  /** Capture in the bar, walked to this step. */
  capture?: CaptureStep
}) {
  const [agentPageOpen, setAgentPageOpen] = useState(true)
  const root = usePresses(presses)
  const website = useRemoteBrowserScene({
    device: 'phone',
    idle: !agentDrives,
    ...(agentDrives && agentIdle ? { shared: true } : {}),
    ...(agentDrives && !agentIdle ? { agent: 'picking' as const } : {}),
  })
  const socket = useMemo(() => agentNoteSocket(live ?? []), [live])
  const [notes, setNotes] = useState<AppNote[]>(initialNotes)
  const [open, setOpen] = useState(!closed)
  const [chatShown, setChatShown] = useState(initialChatShown)
  const [text, setText] = useState('')
  const pointing = useAppPointing({
    projectId: POINTING_PROJECT,
    context: POINTING_CONTEXT,
    socket,
    source: agentDrives ? { kind: 'website', url: AGENT_BROWSER.url } : APP_SOURCE,
    name: agentDrives ? 'Website' : ACME_APP,
    notes,
    onChangeNotes: setNotes,
    agentNotes: agentAppNotesOf(messages),
    onClose: () => setOpen(false),
    ...(capture
      ? {
          capture: sceneCaptureHost(
            capture,
            () => ({
              file: pictureFile(acmePicture('phone'), 'app.svg'),
              image: ACME_PAGE_SIZE.phone,
              source: 'app',
              appViewport: ACME_PAGE_SIZE.phone,
            }),
            () => ({
              file: pictureFile(acmeCropPicture('phone'), 'crop.svg'),
              image: ACME_CAPTURE_CROP.phone,
              source: 'app',
              appViewport: ACME_PAGE_SIZE.phone,
            }),
          ),
        }
      : {}),
  })
  useCaptureStep(
    capture,
    pointing.bar,
    pointing.page.capture,
    ACME_CAPTURE_CROP.phone,
    root as unknown as { current: HTMLElement | null },
  )
  const band =
    (agentDrives && open) || !agentPageOpen ? null : agentShares || agentDrives ? (
      <AgentPageBand
        working={!agentIdle}
        page={AGENT_BROWSER}
        activity={agentStep('picking', BROWSER_VIEWPORT.phone)}
        onWatch={() => {}}
        onClose={() => setAgentPageOpen(false)}
      />
    ) : null
  const bar =
    agentDrives && open
      ? {
          ...pointing.bar,
          agentDrives: true,
          agentWorking: !agentIdle,
          agentCaption: agentPageCaption(AGENT_BROWSER, website.state.agentActivity),
        }
      : pointing.bar
  const all = [OPENING, ...messages]
  const chat = (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' }}>
        <Text style={{ fontWeight: '600' }}>Billing page tweaks</Text>
        <Text style={{ fontSize: 12, color: '#4b5563' }}>{ACME_APP}</Text>
      </View>
      <View style={{ flex: 1, padding: 12, gap: 12 }}>
        {all.map((msg, i) => (
          <MessageRow
            key={msg.id ?? i}
            msg={msg}
            globalIndex={i}
            totalMessages={all.length}
            isThinking={false}
            isLast={i === all.length - 1}
            prevUserMessagesLen={all.length}
            enhancedTotalLength={all.length}
            attachmentImages={CAPTURE_IMAGES}
          />
        ))}
      </View>
      <ChatInput
        {...(band ? { agentBand: band } : {})}
        value={text}
        onChange={setText}
        appNotes={notes}
        onChangeAppNotes={setNotes}
        onPointAtApp={() => {
          setOpen(true)
          setChatShown(false)
        }}
        appName={ACME_APP}
        onOpenWebsite={() => {}}
        {...(projects ? { pointingProjects: projects } : {})}
        onShowNote={(id) => {
          setChatShown(false)
          pointing.showNote(id)
        }}
        linkedNoteId={pointing.linkedNoteId}
        onLinkNote={pointing.onLinkNote}
        attachmentImages={CAPTURE_IMAGES}
        onSend={() => {}}
      />
    </View>
  )
  return (
    <View
      ref={root}
      style={{
        width: 390,
        height: 780,
        borderWidth: 1,
        borderColor: '#d1d5db',
        backgroundColor: '#ffffff',
      }}
    >
      <WebViewFixture.Provider value={billingSurface}>
        <PageBesideChat
          compact
          chatShown={chatShown}
          {...(open && pointing.page.capture ? { capture: pointing.page.capture } : {})}
          {...(open
            ? {
                page: agentDrives ? (
                  <RemoteBrowserView
                    state={website.state}
                    store={website.store}
                    pointing={pointing.page}
                    agentDriving={!agentIdle}
                  />
                ) : (
                  <ProjectAppView url="https://fixture.invalid/billing" pointing={pointing.page} />
                ),
              }
            : {})}
          chat={chat}
          bar={
            <>
              {band}
              <AppPointingBar
                pointing={bar}
                compact
                noteCount={notes.length}
                onShowChat={() => setChatShown(true)}
              />
            </>
          }
        />
      </WebViewFixture.Provider>
    </View>
  )
}

export const POINTING_VIEWS: NativeView[] = [
  {
    id: 'point-phone-pointing',
    title: 'Point at the app: page, blue bar with red Close, Chat · notes',
    render: () => <Phone />,
  },
  {
    id: 'point-phone-chat',
    title: 'Point at the app: the chat with its note rows',
    render: () => <Phone chatShown />,
  },
  {
    id: 'point-phone-closed',
    title: 'Point at the app: the composer’s + before pointing',
    render: () => <Phone closed notes={[]} />,
  },
  {
    id: 'point-phone-sent',
    title: 'Sent notes and an agent’s note on its message and on the page',
    render: () => <Phone notes={[]} messages={SENT} chatShown />,
  },
  {
    id: 'point-phone-agent-page',
    title: 'An agent’s note on the page',
    render: () => <Phone notes={[]} messages={SENT} />,
  },
  {
    id: 'point-phone-group-choose',
    title: 'Point at the app in a group chat: which project, in the + sheet',
    render: () => (
      <Phone closed notes={[]} projects={GROUP_PROJECTS} presses={['Add', 'Point at the app']} />
    ),
  },
  {
    id: 'point-phone-agent-shares',
    title: 'The agent uses a page: its band above the bar under the page, with Watch',
    render: () => <Phone agentShares />,
  },
  {
    id: 'point-phone-agent-shares-chat',
    title: 'The agent uses a page: its band right above the composer, with Watch',
    render: () => <Phone agentShares closed notes={[]} />,
  },
  {
    id: 'point-phone-agent-drives-hide',
    title:
      'Watching the agent drive: Agent driving, its pointer on the page, one agent bar with Hide',
    render: () => <Phone agentDrives notes={[]} />,
  },
  {
    id: 'point-phone-agent-page-open',
    title: 'The agent is done, its page still open: a quiet band with Watch and Close',
    render: () => <Phone agentShares agentIdle closed notes={[]} />,
  },
  {
    id: 'point-phone-agent-drives-idle',
    title:
      'Watching the agent’s page once it is done driving: Agent’s page, The agent’s page, Hide, no hint',
    render: () => <Phone agentDrives agentIdle notes={[]} />,
  },
  {
    id: 'point-phone-tall-thumbnail',
    title: 'A tall picture in a row and a sent message: its top-left part, readable',
    render: () => (
      <Phone
        notes={[TALL]}
        messages={[{ id: 'u1', role: 'user', content: 'This dashboard.', appNotes: [TALL] }]}
        chatShown
      />
    ),
  },
  {
    id: 'capture-phone-offered',
    title: 'Capture in the dock beside Mark',
    render: () => <Phone capture="offered" />,
  },
  {
    id: 'capture-phone-crop',
    title: 'Capture: the picture frozen over the page, drag to crop',
    render: () => <Phone capture="crop" />,
  },
  {
    id: 'capture-phone-cropped',
    title: 'Capture: cropped',
    render: () => <Phone capture="cropped" />,
  },
  {
    id: 'capture-phone-note',
    title: 'Capture: the note first, in a sheet',
    render: () => <Phone capture="note" />,
  },
  {
    id: 'capture-phone-failed',
    title: 'Capture: adding failed, Try again or Cancel',
    render: () => <Phone capture="failed" />,
  },
  {
    id: 'capture-phone-error',
    title: 'Capture: no picture taken, Try again or Cancel',
    render: () => <Phone capture="error" />,
  },
  {
    id: 'capture-phone-added',
    title: 'Capture: added as a row with its picture, “Capture · Billing”',
    render: () => <Phone capture="added" chatShown />,
  },
  {
    id: 'capture-phone-sent',
    title: 'Capture: a sent message shows its picture and note',
    render: () => (
      <Phone
        notes={[]}
        messages={[
          { id: 'u1', role: 'user', content: 'This part, please.', appNotes: [PHONE_CAPTURE] },
        ]}
        chatShown
      />
    ),
  },
  {
    id: 'point-phone-agent-live',
    title: 'An agent’s note on the page while it works',
    render: () => <Phone notes={[]} live={LIVE} />,
  },
]
