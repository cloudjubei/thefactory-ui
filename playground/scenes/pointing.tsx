import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  AgentPageBand,
  AppPointingBar,
  ChatInput,
  MessageRow,
  PageBesideChat,
  PendingMessagesStack,
  ProjectAppView,
  RemoteBrowserView,
  type ChatMessageLike,
} from 'thefactory-ui/web'
import {
  agentAppNotesOf,
  agentPageCaption,
  useAppPointing,
  useRemoteBrowser,
  type AppNote,
  type AppNoteSource,
  type AppPointingMode,
  type AppPointingProject,
  type ChatPendingQueue,
} from 'thefactory-ui/headless'
import type { Scene } from '../showcase/types'
import {
  AGENT_BROWSER,
  BILLING_BROWSER,
  BILLING_PROJECT,
  BROWSER_CONTEXT,
  BROWSER_GROUP_CONTEXT,
  BROWSER_PROJECT,
  BROWSER_VIEWPORT,
  FakeRemoteBrowser,
  PERSON_BROWSER,
  PRICING_URL,
  agentStep,
  plansArea,
  playAgent,
  startTrialPoint,
} from './remoteBrowserFixtures'
import {
  ACME_APP,
  ACME_CAPTURE_CROP,
  ACME_CAPTURE_PATH,
  ACME_PAGE_SIZE,
  APP_SOURCE,
  POINTING_CONTEXT,
  POINTING_PROJECT,
  WEBSITE_SOURCE,
  acmePage,
  agentNote,
  agentNoteSocket,
  agentShowsSocket,
  appNote,
  acmeCropPicture,
  acmePicture,
  captureNote,
  sceneCaptureHost,
  tallNote,
  tallPicture,
  TALL_PICTURE_PATH,
  websiteNote,
  useCaptureStep,
  type CaptureStep,
} from './pointingFixtures'
import { webScreenshotFile } from './screenshotAnnotationFixtures'
import { busyTimeout, busyWhile } from './pageBusy'

const WIDE = { width: 1200, height: 760 }
const PHONE = { width: 390, height: 780 }

const OPENING: ChatMessageLike = {
  id: 'a1',
  role: 'assistant',
  model: 'Sonnet',
  content: 'I’ve updated the billing page. Point at anything that still looks off and I’ll fix it.',
}

export type PointingSceneProps = {
  source?: 'app' | 'website'
  phone?: boolean
  /** No page open yet: the chat alone, its + menu open. */
  closed?: boolean
  mode?: AppPointingMode
  notes?: AppNote[]
  messages?: ChatMessageLike[]
  /** A pick waiting for its note, on the app. */
  pickFirst?: boolean
  /** Notes the agent makes while it works, pushed by the socket before its reply. */
  live?: AppNote[]
  options?: boolean
  collapsed?: boolean
  chatShown?: boolean
  flash?: string
  linked?: string
  numbers?: boolean
  pictures?: boolean
  thinking?: boolean
  /**
   * A group chat on a website: the agent shows its note on the page it opened under the group's
   * other project, and the page beside the chat switches there before the note flashes.
   */
  shownElsewhere?: boolean
  /** A group chat: its projects, asked for from the + menu. */
  projects?: AppPointingProject[]
  /** The + menu entry pressed: the project choice it asks first. */
  choose?: 'Point at the app' | 'Open a website'
  /** The agent uses a page of its own, not shown: a band of the composer with Watch. */
  agentShares?: boolean
  /** The page shown is the one the agent drives: the bar’s Close is a neutral Hide. */
  agentDrives?: boolean
  /** The agent's turn ended with its page still open: the quiet band with Close, or the bar named The agent's page. */
  agentIdle?: boolean
  /** Capture in the bar, walked to this step. */
  capture?: CaptureStep
}

const svgUrl = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

/** The kept pictures a scene's rows and messages show. */
function scenePicture(path: string): Promise<string | null> {
  if (path === TALL_PICTURE_PATH) return Promise.resolve(svgUrl(tallPicture()))
  return Promise.resolve(path === ACME_CAPTURE_PATH ? svgUrl(acmeCropPicture()) : null)
}

/** What a website's frame shows, as the picture a scene's Capture takes of it. */
function framePixels(
  frame: { data: string; metadata: { deviceWidth: number; deviceHeight: number } } | null,
) {
  if (!frame) throw new Error('Wait for the page to show, then capture it.')
  const size = { width: frame.metadata.deviceWidth, height: frame.metadata.deviceHeight }
  return {
    file: webScreenshotFile(atob(frame.data), 'page.svg'),
    image: size,
    source: 'app' as const,
    appViewport: size,
  }
}

/** Presses a menu entry by its label, once the menu a state opened is drawn. */
function usePressItem(root: { current: HTMLElement | null }, label: string | undefined) {
  useEffect(() => {
    if (!label) return
    return busyTimeout(() => {
      const items = root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []
      ;[...items].find((item) => item.textContent?.startsWith(label))?.click()
    }, 50)
  }, [root, label])
}

/** Presses a control by its name once, after the first paint: how a state opens a menu or panel. */
function usePress(root: { current: HTMLElement | null }, label: string | undefined) {
  useEffect(() => {
    if (!label) return
    const button = root.current?.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)
    button?.click()
  }, [root, label])
}

function Thread({ messages }: { messages: ChatMessageLike[] }) {
  const all = [OPENING, ...messages]
  return (
    <div className="flex flex-col gap-3">
      {all.map((msg, i) => (
        <MessageRow
          key={msg.id ?? i}
          msg={msg}
          getAttachmentPreviewUrl={scenePicture}
          globalIndex={i}
          totalMessages={all.length}
          isThinking={false}
          isLast={i === all.length - 1}
          prevUserMessagesLen={all.length}
          enhancedTotalLength={all.length}
        />
      ))}
    </div>
  )
}

function queueOf(items: ChatPendingQueue['items']): ChatPendingQueue {
  return {
    items,
    paused: false,
    sendNowMode: 'interrupts-turn',
    enqueue: () => {},
    edit: () => {},
    remove: () => {},
    sendNow: async () => {},
    pause: () => {},
  }
}

function useWebsite(
  onAddNotes: (notes: AppNote[]) => void,
  play: boolean,
  inGroup: boolean,
  agentDrives: boolean,
  agentPlays: boolean,
) {
  const fake = useMemo(
    () =>
      new FakeRemoteBrowser({
        sessions: [agentDrives ? AGENT_BROWSER : PERSON_BROWSER],
        viewport: BROWSER_VIEWPORT.desktop,
        ...(inGroup ? { elsewhere: { [BILLING_PROJECT]: [BILLING_BROWSER] } } : {}),
      }),
    [inGroup, agentDrives],
  )
  const take = useRef(onAddNotes)
  take.current = onAddNotes
  const { state, store } = useRemoteBrowser({
    projectId: BROWSER_PROJECT,
    context: inGroup ? BROWSER_GROUP_CONTEXT : BROWSER_CONTEXT,
    visible: true,
    api: fake.api,
    socket: fake.socket,
    connected: true,
    onAddNotes: (notes) => take.current(notes),
  })
  const played = useRef(false)
  useEffect(() => {
    if ((!play && !agentDrives) || played.current || state.status !== 'live' || !state.frame) return
    played.current = true
    const viewport = {
      width: state.frame.metadata.deviceWidth,
      height: state.frame.metadata.deviceHeight,
    }
    if (agentDrives) {
      if (agentPlays) playAgent(fake, 'picking', viewport)
      return
    }
    const run = async () => {
      await store.pick(startTrialPoint(viewport))
      store.addDraft('Make this the main button: filled, not outlined.')
      const area = plansArea(viewport)
      await store.mark({ ...area, height: Math.min(area.height, viewport.height - area.y - 8) })
      store.addDraft('The cards feel cramped. More space between them.')
    }
    void busyWhile(run())
  }, [play, agentDrives, agentPlays, fake, state.status, state.frame, store])
  return { state, store }
}

function Pointing({
  source = 'app',
  phone = false,
  closed = false,
  mode = 'pick',
  notes: initialNotes = [],
  messages: initialMessages = [],
  pickFirst = false,
  options = false,
  collapsed = false,
  chatShown: initialChatShown = false,
  flash,
  linked,
  numbers = true,
  pictures = true,
  thinking = false,
  live,
  shownElsewhere = false,
  projects,
  choose,
  agentShares = false,
  agentDrives = false,
  agentIdle = false,
  capture,
}: PointingSceneProps) {
  const [agentPageOpen, setAgentPageOpen] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(!closed)
  const [chatShown, setChatShown] = useState(initialChatShown)
  const [notes, setNotes] = useState<AppNote[]>(initialNotes)
  const [messages, setMessages] = useState<ChatMessageLike[]>(initialMessages)
  const [text, setText] = useState('')
  const [frameUrl, setFrameUrl] = useState<string>()
  const website = useWebsite(
    (added) => setNotes((current) => [...current, ...added]),
    source === 'website' &&
      initialNotes.length === 0 &&
      !closed &&
      !shownElsewhere &&
      !capture &&
      !agentDrives,
    shownElsewhere,
    agentDrives,
    !agentIdle,
  )
  const pageSource: AppNoteSource =
    source === 'app'
      ? APP_SOURCE
      : website.state.address
        ? { kind: 'website', url: website.state.address }
        : WEBSITE_SOURCE
  const socket = useMemo(
    () =>
      shownElsewhere
        ? agentShowsSocket(
            BROWSER_GROUP_CONTEXT,
            BILLING_NOTE,
            { projectId: BILLING_PROJECT, sessionId: BILLING_BROWSER.sessionId },
            SHOW_AFTER_MS,
          )
        : agentNoteSocket(live ?? []),
    [live, shownElsewhere],
  )
  const pointing = useAppPointing({
    projectId: shownElsewhere ? BROWSER_PROJECT : POINTING_PROJECT,
    context: shownElsewhere ? BROWSER_GROUP_CONTEXT : POINTING_CONTEXT,
    socket,
    onShowPage: (shownPage) => website.store.showPage(shownPage),
    source: pageSource,
    name: source === 'app' ? ACME_APP : 'Website',
    notes,
    onChangeNotes: setNotes,
    agentNotes: agentAppNotesOf(messages),
    onClose: () => setOpen(false),
    ...(capture
      ? {
          capture: sceneCaptureHost(
            capture,
            () =>
              source === 'app'
                ? {
                    file: webScreenshotFile(acmePicture(), 'app.svg'),
                    image: ACME_PAGE_SIZE.wide,
                    source: 'app',
                    appViewport: ACME_PAGE_SIZE.wide,
                  }
                : framePixels(website.state.frame),
            () => ({
              file: webScreenshotFile(acmeCropPicture(), 'crop.svg'),
              image: ACME_CAPTURE_CROP.wide,
              source: 'app',
              appViewport: ACME_PAGE_SIZE.wide,
            }),
          ),
        }
      : {}),
  })
  const { page } = pointing
  const bar =
    agentDrives && open
      ? {
          ...pointing.bar,
          agentDrives: true,
          agentWorking: !agentIdle,
          agentCaption: agentPageCaption(AGENT_BROWSER, website.state.agentActivity),
        }
      : pointing.bar
  useEffect(() => {
    bar.onModeChange(mode)
    bar.onOptionsChange({ ...bar.options, numbers, pictures })
    if (linked) pointing.onLinkNote(linked)
  }, [])
  useEffect(() => {
    const blob = URL.createObjectURL(
      new Blob([acmePage({ autoPick: pickFirst })], { type: 'text/html' }),
    )
    setFrameUrl(blob)
    return () => URL.revokeObjectURL(blob)
  }, [pickFirst])
  useCaptureStep(
    capture,
    bar,
    page.capture,
    ACME_CAPTURE_CROP.wide,
    root,
    source === 'app' || !!website.state.frame,
  )
  const shown = flash ? { ...page, flashNoteId: flash } : page
  usePress(root, closed ? 'Add' : undefined)
  usePress(root, options ? 'Options' : undefined)
  usePress(root, collapsed ? 'Collapse notes' : undefined)
  usePressItem(root, choose)
  const band =
    (agentDrives && open) || !agentPageOpen ? null : agentShares || agentDrives ? (
      <AgentPageBand
        working={!agentIdle}
        page={AGENT_BROWSER}
        activity={agentStep('picking', BROWSER_VIEWPORT.desktop)}
        onWatch={() => {}}
        onClose={() => setAgentPageOpen(false)}
      />
    ) : null

  const pageView =
    source === 'app' ? (
      <ProjectAppView url={frameUrl} pointing={shown} style={{ width: '100%', height: '100%' }} />
    ) : (
      <RemoteBrowserView
        state={website.state}
        store={website.store}
        pointing={shown}
        agentDriving={agentDrives && !agentIdle}
      />
    )
  const chat = (
    <div className="flex h-full min-h-0 flex-col bg-(--surface-base)">
      <div className="flex items-center gap-2 border-b border-(--border-subtle) px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-(--text-primary)">Billing page tweaks</div>
          <div className="text-[12px] text-(--text-secondary)">{ACME_APP}</div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <Thread messages={messages} />
      </div>
      {thinking ? (
        <PendingMessagesStack
          queue={queueOf([
            { id: 'q1', text: 'And the header too', attachments: [], appNotes: QUEUED },
          ])}
          busy
        />
      ) : null}
      <ChatInput
        value={text}
        onChange={setText}
        appNotes={notes}
        onChangeAppNotes={setNotes}
        onPointAtApp={() => setOpen(true)}
        appName={ACME_APP}
        onOpenWebsite={() => setOpen(true)}
        {...(projects ? { pointingProjects: projects } : {})}
        {...(band ? { agentBand: band } : {})}
        {...(open && !phone ? { pointing: bar } : {})}
        onShowNote={pointing.showNote}
        getAttachmentPreviewUrl={scenePicture}
        linkedNoteId={pointing.linkedNoteId}
        onLinkNote={pointing.onLinkNote}
        isThinking={thinking}
        queueWhileThinking
        onSend={(content, _files, meta) => {
          setMessages((current) => [
            ...current,
            {
              id: `u${current.length}`,
              role: 'user',
              content,
              ...(meta?.appNotes?.length ? { appNotes: meta.appNotes } : {}),
            },
          ])
        }}
        clearOnSend
        leftHints={null}
        rightHints={null}
      />
    </div>
  )
  const size = phone ? PHONE : WIDE
  return (
    <div
      ref={root}
      className="flex overflow-hidden rounded-[10px] border border-(--border-default) bg-(--surface-base) shadow-(--shadow-2)"
      style={{ width: size.width, maxWidth: '100%', height: size.height }}
    >
      <PageBesideChat
        className="w-full"
        {...(open ? { page: pageView } : {})}
        chat={chat}
        compact={phone}
        chatShown={chatShown}
        {...(open && page.capture ? { capture: page.capture } : {})}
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
    </div>
  )
}

function At({ children }: { children: ReactNode }) {
  return <div className="flex justify-center">{children}</div>
}

const GROUP_PROJECTS: AppPointingProject[] = [
  { id: 'acme-web', title: 'Acme Web', hasApp: true },
  { id: 'acme-api', title: 'Acme API', hasApp: false },
  { id: 'acme-admin', title: 'Acme Admin', hasApp: true },
]

const TWO = [appNote('upgrade', 'Make it the main button, filled.'), appNote('renew', '')]
const THREE = [...TWO, appNote('cards', 'Too tight between the cards.')]
const PHONE_TWO = [
  appNote('upgrade', 'Make it the main button, filled.', 'phone'),
  appNote('team', '', 'phone'),
]
const QUEUED = [appNote('heading', 'A little smaller.')]
const TWO_PAGES = [
  websiteNote('note-billing', 'https://acme.dev/billing', 'The total is cut off here.'),
  websiteNote('note-plans', PRICING_URL, 'The cards feel cramped. More space between them.'),
]
const WITH_CAPTURE = [...TWO, captureNote('Make the renewal date bolder and the button filled.')]
const SENT_CAPTURE: ChatMessageLike[] = [
  {
    id: 'u1',
    role: 'user',
    content: 'This part, please.',
    appNotes: [captureNote('Make the renewal date bolder and the button filled.')],
  },
]

const SENT: ChatMessageLike[] = [
  {
    id: 'u1',
    role: 'user',
    content: 'These three, please.',
    appNotes: THREE,
  },
]

const AGENT_PICK: ChatMessageLike[] = [
  ...SENT,
  {
    id: 'a2',
    role: 'assistant',
    model: 'Sonnet',
    content: 'Done. One more I noticed: this heading sits too close to the renewal line.',
    appNotes: [agentNote('heading', 'Too close to the line under it.')],
  },
]

const AGENT_MARK: ChatMessageLike[] = [
  ...SENT,
  {
    id: 'a2',
    role: 'assistant',
    model: 'Sonnet',
    content: 'The invoices table should line up with the cards above it. Here:',
    appNotes: [agentNote('invoices', 'Indent this to match the cards.')],
  },
]

const TALL = tallNote('Readable even in the row: the heading and the first panel.')
const TALL_SENT: ChatMessageLike[] = [
  { id: 'u1', role: 'user', content: 'This whole dashboard, please.', appNotes: [TALL] },
]

const LIVE = [agentNote('upgrade', 'Filled now. Does this read as the main button?')]

const SHOW_AFTER_MS = 1200

const BILLING_NOTE: AppNote = {
  id: 'agent-billing-plans',
  projectId: BILLING_PROJECT,
  author: 'agent',
  comment: 'These plans should match the pricing page you have open.',
  targets: [
    { kind: 'area', rect: { ...plansArea(BROWSER_VIEWPORT.desktop), space: 'app-viewport' } },
  ],
  source: { kind: 'website', url: BILLING_BROWSER.url, title: BILLING_BROWSER.title },
}

const SHOWN_ELSEWHERE: ChatMessageLike[] = [
  {
    id: 'a2',
    role: 'assistant',
    model: 'Sonnet',
    content: 'The billing app lists the plans differently. Here, on its page:',
    appNotes: [BILLING_NOTE],
  },
]

const play = (props: PointingSceneProps) => () => (
  <At>
    <Pointing {...props} />
  </At>
)

export const POINTING_SCENES: Scene[] = [
  {
    id: 'point-at-things',
    title: 'Point at things from a chat',
    component: 'ComposerAddMenu / AppPointingBar / AppNoteRows / PageBesideChat / AgentPageBand',
    group: 'Chat',
    wide: true,
    description:
      'Start from the composer’s + menu. While pointing, the page sits beside the chat and a blue bar right above the composer holds Browse / Pick / Mark, Options and a red Close; the page itself has no tools. Notes are rows inside the composer.',
    states: [
      {
        id: 'menu',
        title: 'The + menu',
        description: 'Attach a file, Point at the app (beside this chat), Open a website.',
        render: play({ closed: true }),
      },
      {
        id: 'app-pick',
        title: 'Pointing at the app, two notes',
        description:
          'The bar says what is pointed at and where; picked things keep a numbered badge and outline; the rows show picture, label, where and the note.',
        render: play({ notes: TWO }),
      },
      {
        id: 'pick-note-first',
        title: 'A pick asks for its note first',
        description: 'Note for the agent, then Add to message.',
        render: play({ notes: TWO, pickFirst: true }),
      },
      {
        id: 'mark',
        title: 'Mark an area in the app',
        description: 'Mark works in the project app too: drag across an area.',
        render: play({ mode: 'mark', notes: THREE }),
      },
      {
        id: 'options',
        title: 'Options',
        description: 'Keep picking after a note, Picture with each note, Numbers on the page.',
        render: play({ notes: TWO, options: true }),
      },
      {
        id: 'linked',
        title: 'Row and badge linked',
        description: 'Hovering a row outlines its target on the page, and the other way round.',
        render: play({ notes: THREE, linked: 'note-cards' }),
      },
      {
        id: 'collapsed',
        title: 'Notes folded',
        description: 'The chevron folds the rows to one line and opens them again.',
        render: play({ notes: THREE, collapsed: true }),
      },
      {
        id: 'no-pictures-no-numbers',
        title: 'Pictures and numbers off',
        description: 'With both options off the rows lose their pictures and the page its badges.',
        render: play({ notes: TWO, pictures: false, numbers: false }),
      },
      {
        id: 'website',
        title: 'Pointing at a website',
        description: 'Same bar and rows for any address; the browser keeps only its address bar.',
        render: play({ source: 'website' }),
      },
      {
        id: 'website-two-pages',
        title: 'Notes from two pages',
        description:
          'The page shows only its own notes, each with its row’s number: note 1 was made on another page, so this page’s note is 2.',
        render: play({ source: 'website', notes: TWO_PAGES, mode: 'browse' }),
      },
      {
        id: 'group-menu',
        title: 'The + menu in a group chat',
        description:
          'A group or Overseer chat points at one of its projects: Point at the app names a project’s app, or the only one with an app.',
        render: play({ closed: true, projects: GROUP_PROJECTS }),
      },
      {
        id: 'group-choose-app',
        title: 'Which project’s app',
        description:
          'Point at the app asks which project first, in the same menu: only projects with an app. Back returns to the menu.',
        render: play({ closed: true, projects: GROUP_PROJECTS, choose: 'Point at the app' }),
      },
      {
        id: 'group-choose-website',
        title: 'Which project a website opens under',
        description: 'Open a website asks the same, offering every project of the chat.',
        render: play({ closed: true, projects: GROUP_PROJECTS, choose: 'Open a website' }),
      },
      {
        id: 'agent-shares',
        title: 'The agent uses a page while pointing at the app',
        description:
          'A band of the composer in the agent’s colour, above the pointing bar: Agent is using a page, its address, what it is doing now, and Watch. Close stays red: the app is the person’s.',
        render: play({ notes: TWO, mode: 'browse', agentShares: true }),
      },
      {
        id: 'agent-shares-closed',
        title: 'The agent uses a page, no page open',
        description:
          'The same band sits right above the composer, where the pointing bar would: Watch opens the agent’s page beside the chat.',
        render: play({ closed: true, agentShares: true }),
      },
      {
        id: 'agent-page-open',
        title: 'The agent is done, its page still open',
        description:
          'The agent’s turn ended but its page stays open: a quiet band, no pulsing dot, neutral colours — The agent’s page is open and its address, Watch, and a Close (x) that closes the agent’s page. Press it: the band goes.',
        render: play({ closed: true, agentShares: true, agentIdle: true }),
      },
      {
        id: 'agent-drives-hide',
        title: 'Watching the agent: one bar, Hide not Close',
        description:
          'The agent’s page beside the chat while it drives it: its turn runs and its latest step is a pointing call. Its pointer moves to what it picks and outlines it. One bar, no separate band: Agent is using this page and its address, what it is doing now (Picking “Start trial” link), the modes, Options and a neutral Hide — The agent keeps working; hiding never stops it. The page’s own bar says Agent driving (running colour) with Take over.',
        render: play({ source: 'website', mode: 'browse', agentDrives: true }),
      },
      {
        id: 'agent-drives-idle',
        title: 'Watching the agent’s page once it is done',
        description:
          'The agent is done driving for now — another tool call, a question to the person, text to the person or its turn ending — with its page beside the chat: the bar reads The agent’s page, no pulsing dot, no caption and no The agent keeps working — the modes with what a press does, Options and Hide. The page’s own bar says Agent’s page in neutral colours, Take over still there.',
        render: play({ source: 'website', mode: 'browse', agentDrives: true, agentIdle: true }),
      },
      {
        id: 'tall-thumbnail',
        title: 'A tall picture in a row',
        description:
          'A large or tall picture shows its top-left part at a readable scale in the row and the sent message, not the whole page squashed; opening it shows all of it.',
        render: play({ notes: [TALL], messages: TALL_SENT, mode: 'browse' }),
      },
      {
        id: 'sent',
        title: 'A sent message shows its notes',
        description: 'Number, picture, label and note under the message.',
        render: play({ messages: SENT }),
      },
      {
        id: 'queued',
        title: 'Notes queued while the agent works',
        description: 'A message with notes waits in the queue; more notes can be added.',
        render: play({ notes: THREE, thinking: true }),
      },
    ],
  },
  {
    id: 'capture-from-the-bar',
    title: 'Capture from the pointing bar',
    component: 'AppPointingBar (Capture) / AppPageCaptureLayer / NoteForAgentPopover / AppNoteRows',
    group: 'Chat',
    wide: true,
    description:
      'Capture is the fourth tool beside Browse / Pick / Mark: one press takes a picture of the page, the picture is frozen over the page to crop, the note comes first, and Add to message keeps it as a row with its picture, “Capture · <page>”. Offered only where the host can take a picture.',
    states: [
      {
        id: 'offered',
        title: 'Capture beside Mark',
        description: 'Capture: take a picture of the page and crop it.',
        render: play({ notes: TWO, capture: 'offered' }),
      },
      {
        id: 'taking',
        title: 'Taking the picture',
        description: 'Nothing covers the page while the host takes its picture.',
        render: play({ notes: TWO, capture: 'taking' }),
      },
      {
        id: 'crop',
        title: 'The picture frozen over the page',
        description: 'Drag across the picture to crop it, take the whole picture, or Cancel.',
        render: play({ notes: TWO, capture: 'crop' }),
      },
      {
        id: 'cropped',
        title: 'Cropped',
        description: 'The part kept is outlined and the rest dimmed.',
        render: play({ notes: TWO, capture: 'cropped' }),
      },
      {
        id: 'note',
        title: 'The note first',
        description: 'Capture 3 asks for its note for the agent, then Add to message.',
        render: play({ notes: TWO, capture: 'note' }),
      },
      {
        id: 'adding',
        title: 'Adding',
        description: 'The crop is kept with the chat before its row shows.',
        render: play({ notes: TWO, capture: 'adding' }),
      },
      {
        id: 'failed',
        title: 'Adding failed',
        description: 'Why, with Try again and Cancel.',
        render: play({ notes: TWO, capture: 'failed' }),
      },
      {
        id: 'error',
        title: 'No picture taken',
        description: 'The host could not take the picture: why, with Try again and Cancel.',
        render: play({ notes: TWO, capture: 'error' }),
      },
      {
        id: 'added',
        title: 'Added as a row',
        description:
          'A normal note row with its picture and “Capture · Billing”; the bar goes back to the mode before.',
        render: play({ notes: TWO, capture: 'added' }),
      },
      {
        id: 'rows',
        title: 'A Capture among the notes',
        render: play({ notes: WITH_CAPTURE, mode: 'browse' }),
      },
      {
        id: 'sent',
        title: 'A sent message shows its Capture',
        description: 'Number, picture, label and the note under the message.',
        render: play({ messages: SENT_CAPTURE, mode: 'browse' }),
      },
      {
        id: 'website',
        title: 'Capture a website',
        description: 'The frame the website shows is the picture; the same crop and note.',
        render: play({ source: 'website', capture: 'cropped' }),
      },
    ],
  },
  {
    id: 'point-at-things-phone',
    title: 'Point at things from a chat (phone)',
    component: 'AppPointingBar (compact) / PageBesideChat (compact)',
    group: 'Chat',
    description:
      'On a phone the page takes the screen with the blue bar under it: a red Close, Browse / Pick / Mark and Chat with its notes.',
    states: [
      {
        id: 'pointing',
        title: 'Pointing at the app',
        render: play({ phone: true, notes: PHONE_TWO }),
      },
      {
        id: 'chat',
        title: 'The chat with its notes',
        render: play({ phone: true, notes: PHONE_TWO, chatShown: true }),
      },
      {
        id: 'menu',
        title: 'The + menu',
        render: play({ phone: true, closed: true }),
      },
      {
        id: 'group-choose',
        title: 'Which project, in a group chat',
        render: play({
          phone: true,
          closed: true,
          projects: GROUP_PROJECTS,
          choose: 'Point at the app',
        }),
      },
      {
        id: 'agent-shares',
        title: 'The agent uses a page while pointing at the app',
        description: 'The agent’s band sits above the bar under the page, with Watch.',
        render: play({ phone: true, notes: PHONE_TWO, agentShares: true }),
      },
      {
        id: 'agent-drives-hide',
        title: 'Watching the agent: one bar under the page, Hide',
        description:
          'The agent’s page takes the screen while it drives it, with its pointer on what it picks; the page’s own bar says Agent driving and the bar under it is the agent’s: Agent is using this page, what it is doing, The agent keeps working and a neutral Hide.',
        render: play({ phone: true, source: 'website', mode: 'browse', agentDrives: true }),
      },
      {
        id: 'agent-page-open',
        title: 'The agent is done, its page still open',
        description:
          'The quiet band above the composer: The agent’s page is open, Watch and Close.',
        render: play({ phone: true, closed: true, agentShares: true, agentIdle: true }),
      },
      {
        id: 'agent-drives-idle',
        title: 'Watching the agent’s page once it is done',
        description:
          'The agent is done driving for now: the page’s own bar says Agent’s page in neutral colours, and the bar under it reads The agent’s page, with Hide and no hint.',
        render: play({
          phone: true,
          source: 'website',
          mode: 'browse',
          agentDrives: true,
          agentIdle: true,
        }),
      },
    ],
  },
  {
    id: 'agent-notes',
    title: 'Agent notes on the page and in its messages',
    component: 'AppPageNotes / SentAppNotes',
    group: 'Chat',
    wide: true,
    description:
      'Notes an agent makes look like the person’s, marked as the agent’s: a badge in the agent’s colour on the page, and rows in its message.',
    states: [
      {
        id: 'agent-pick',
        title: 'An agent’s pick',
        render: play({ messages: AGENT_PICK, mode: 'browse' }),
      },
      {
        id: 'agent-mark',
        title: 'An agent’s mark',
        render: play({ messages: AGENT_MARK, mode: 'browse' }),
      },
      {
        id: 'agent-live',
        title: 'An agent’s note while it works',
        description:
          'The agent’s note shows on the page as it makes it, before its reply is in the chat.',
        render: play({ messages: SENT, mode: 'browse', thinking: true, live: LIVE }),
      },
      {
        id: 'agent-shows',
        title: 'The agent shows one of the person’s notes',
        description: 'The note it shows flashes on the page.',
        render: play({ notes: TWO, mode: 'browse', flash: 'note-upgrade' }),
      },
      {
        id: 'agent-shows-elsewhere',
        title: 'The agent shows a note on another page of a group chat',
        description:
          'In a group chat the agent’s page may be under another project of the group. When it shows a note there, the page beside the chat switches to that page, then the note flashes.',
        render: play({
          source: 'website',
          messages: SHOWN_ELSEWHERE,
          mode: 'browse',
          shownElsewhere: true,
        }),
      },
    ],
  },
]
