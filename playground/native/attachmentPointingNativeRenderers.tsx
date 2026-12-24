import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ScrollView, Text, View } from 'react-native'
import { getChatContextKey } from 'thefactory-tools/utils'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { ChatAttachmentMedia } from '../../src/headless/api/attachmentMediaApi'
import { useAttachmentPointing } from '../../src/headless/hooks/useAttachmentPointing'
import { useNotesPanel } from '../../src/headless/hooks/useNotesPanel'
import type {
  AppNote,
  AppNoteSocket,
  AttachmentPlace,
} from '../../src/headless/utils/appNotesTypes'
import { attachmentFileOf } from '../../src/headless/utils/attachmentPointing'
import type {
  AttachmentEarlierNotes,
  AttachmentFile,
} from '../../src/headless/utils/attachmentPointingTypes'
import { attachmentEarlierNotes } from '../../src/headless/utils/attachmentEarlierNotes'
import { attachmentNotesPanelNotes } from '../../src/headless/utils/notesPanel'
import { attachmentTileOf } from '../../src/headless/utils/attachmentTile'
import type {
  AttachedHtmlFrameHost,
  AttachedHtmlFrameState,
} from '../../src/headless/utils/attachedHtmlFrameTypes'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
import { NOTES_PANEL_START } from '../../src/headless/utils/notesPanelConstants'
import type {
  NotesPanelNotes,
  NotesPanelShown,
  NotesPanelState,
} from '../../src/headless/utils/notesPanelTypes'
import { PdfDocumentTextModel } from '../../src/headless/utils/PdfDocumentTextModel'
import { REMOTE_BROWSER_EVENT } from '../../src/headless/utils/remoteBrowserConstants'
import type { RemoteBrowserAgentActivity } from '../../src/headless/utils/remoteBrowserTypes'
import { loadPdfjsDocument, renderPdfjsPage } from '../../src/web/utils/pdfjsDocument'
import { DesignHostProvider } from '../../src/native/compound/design/DesignHostContext'
import type { DesignHost } from '../../src/native/compound/design/designNativeTypes'
import AppNoteRows from '../../src/native/compound/chat/AppNoteRows'
import ChatInput from '../../src/native/compound/chat/ChatInput'
import MessageRow from '../../src/native/compound/chat/MessageRow'
import ToolCallCard from '../../src/native/compound/chat/ToolCall/ToolCallCard'
import AttachedHtmlView from '../../src/native/compound/chat/attachments/AttachedHtmlView'
import AttachmentTile from '../../src/native/compound/chat/attachments/AttachmentTile'
import AttachmentViewer from '../../src/native/compound/chat/attachments/AttachmentViewer'
import { ChatAttachmentsProvider } from '../../src/native/compound/chat/attachments/ChatAttachmentsContext'
import ChatVideoTile from '../../src/native/compound/chat/attachments/ChatVideoTile'
import type {
  AttachmentPagesStart,
  AttachmentPointingAway,
  NativeChatAttachments,
} from '../../src/native/compound/chat/attachments/attachmentViewerTypes'
import {
  ATTACHMENT_SCENE_POINT_AGAIN_NEW,
  ATTACHMENT_SCENE_POINT_AGAIN_SENT,
  ATTACHMENT_SCENE_RECORDING_FILE,
  ATTACHMENT_SCENE_RECORDING_NOTES,
} from '../scenes/attachmentPart4Fixtures'
import {
  attachmentScenePageOf,
  attachmentScenePictureOf,
  ATTACHMENT_SCENE_SIGN_OFF_PHONE_ROUTES,
  useAttachmentScenePictures,
  type AttachmentScenePictures,
} from '../scenes/attachmentScenePictures'
import type { NativeAttachmentImages } from '../../src/native/compound/chat/chatNativeTypes'
import { MediaHostProvider } from '../../src/native/compound/chat/signoff/MediaHostContext'
import type { InlineVideo, MediaHost } from '../../src/native/compound/chat/signoff/signoffTypes'
import SignOffAttachedFiles from '../../src/native/compound/process/SignOffAttachedFiles'
import AttachedHtmlSetting from '../../src/native/compound/settings/AttachedHtmlSetting'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  ATTACHMENT_SCENE_AGENT_MARK,
  ATTACHMENT_SCENE_APP_PLACE,
  ATTACHMENT_SCENE_CODE,
  ATTACHMENT_SCENE_CONTEXT,
  ATTACHMENT_SCENE_CSV,
  ATTACHMENT_SCENE_FILES,
  ATTACHMENT_SCENE_HTML_PAGE_OF,
  ATTACHMENT_SCENE_HTML_PAGES,
  ATTACHMENT_SCENE_LONG_PATH,
  ATTACHMENT_SCENE_MADE,
  ATTACHMENT_SCENE_MANY,
  ATTACHMENT_SCENE_MARKDOWN,
  ATTACHMENT_SCENE_MEDIA,
  ATTACHMENT_SCENE_NOTES,
  ATTACHMENT_SCENE_OPEN_PAGE,
  ATTACHMENT_SCENE_PATHS,
  ATTACHMENT_SCENE_PDF_URL,
  ATTACHMENT_SCENE_REPLY,
  ATTACHMENT_SCENE_SAME_SECOND,
  ATTACHMENT_SCENE_SENT,
  ATTACHMENT_SCENE_SIGN_OFF,
  ATTACHMENT_SCENE_WAITING,
  attachmentSceneComposer,
  attachmentSceneFrame,
  attachmentSceneOpening,
  attachmentScenePointable,
  attachmentSceneSentNoteOf,
  attachmentSceneVideoChat,
  attachmentSceneWaitingAsk,
  type AttachmentSceneHtmlPage,
  type AttachmentSceneHtmlState,
  type AttachmentSceneKind,
  type AttachmentSceneSentNote,
  type AttachmentSceneState,
} from '../scenes/attachmentPointingFixtures'
import { ATTACHMENT_SCENE_PDF_TEXT } from '../scenes/attachmentPdfText'
import { AttachmentSceneApi } from '../scenes/attachmentSceneApi'
import { OnFixtures } from '../scenes/onFixtures'
import { busyTimeout, busyWhile } from '../scenes/pageBusy'
import { WebViewFixture } from './stubs/webview'

type SceneKind = AttachmentSceneKind | 'csv'

const FAR_OFF = '2999-01-01T00:00:00.000Z'
const VIDEO_LENGTH_SEC = 42
const PHONE = { width: 375, height: 760 } as const
const noop = () => {}

const NO_SOCKET: AppNoteSocket = { on: () => noop }

const TEXTS: Partial<Record<SceneKind, string>> = {
  md: ATTACHMENT_SCENE_MARKDOWN,
  code: ATTACHMENT_SCENE_CODE,
  csv: ATTACHMENT_SCENE_CSV,
}

const NO_PICTURES: AttachmentScenePictures = {
  image: '',
  overseer: '',
  app: '',
  website: '',
  videoPoster: '',
  firstPage: '',
  notes: {},
}

const ScenePictures = createContext<AttachmentScenePictures>(NO_PICTURES)

function useImages(): NativeAttachmentImages {
  const pictures = useContext(ScenePictures)
  return useMemo(
    () => ({
      sourceOf: (path: string) => {
        const uri = attachmentScenePictureOf(pictures, path)
        return uri ? { uri } : undefined
      },
      pageSourceOf: (path: string, page: number) => {
        const uri = attachmentScenePageOf(pictures, path, page)
        return uri ? { uri } : undefined
      },
    }),
    [pictures],
  )
}

const HTML_HOST: AttachedHtmlFrameHost = { reloadKey: 0, onFrameEvent: noop, reload: noop }

const SENT = ATTACHMENT_SCENE_SENT
const REPLY = ATTACHMENT_SCENE_REPLY

/** The app's share sheet and save, standing in: the PDF's strip shows Print or share and Download. */
const FILE_HOST: DesignHost = { shareFile: async () => {}, downloadFile: async () => {} }

const VIEWING: NativeChatAttachments = {
  onOpen: noop,
  pointing: { onPointAt: noop },
  onOpenNote: noop,
  pageNow: ATTACHMENT_SCENE_APP_PLACE,
}

/**
 * The browser's own player standing in for the app's: it plays, seeks, pauses and tells its time,
 * and draws its own controls only where the caller has no bar of its own. `autoPlay` starts it as
 * the app's player does once it is ready; it stays muted unless the caller sounds it.
 */
function BrowserInlineVideo({
  video,
  autoPlay = false,
}: {
  video: InlineVideo
  autoPlay?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const { handleRef, startAtSec, onMetadata, onPlayingChange, onTimeChange, onDuration } = video
  const controls = video.controls !== false
  useEffect(() => {
    handleRef.current = {
      enterFullscreen: noop,
      seek: (atSec) => {
        if (ref.current) ref.current.currentTime = atSec
      },
      pause: () => ref.current?.pause(),
      play: () => void ref.current?.play(),
      time: () => ref.current?.currentTime ?? 0,
    }
    return () => {
      handleRef.current = null
    }
  }, [handleRef])
  return (
    <video
      ref={ref}
      src={video.uri}
      muted={video.muted !== false}
      autoPlay={autoPlay}
      playsInline
      controls={controls}
      style={{ width: '100%', height: '100%', backgroundColor: '#000000' }}
      onLoadedMetadata={({ currentTarget }) => {
        onMetadata({ width: currentTarget.videoWidth, height: currentTarget.videoHeight })
        if (Number.isFinite(currentTarget.duration)) onDuration?.(currentTarget.duration)
        if (startAtSec) currentTarget.currentTime = startAtSec
      }}
      onPlay={() => onPlayingChange(true)}
      onPause={() => onPlayingChange(false)}
      onTimeUpdate={({ currentTarget }) => onTimeChange?.(currentTarget.currentTime)}
    />
  )
}

const PLAYER: MediaHost = { renderInlineVideo: (video) => <BrowserInlineVideo video={video} /> }

/** The stand-in player starting at once, as the app's does: a tile's callout plays its video. */
const PLAYING_PLAYER: MediaHost = {
  renderInlineVideo: (video) => <BrowserInlineVideo video={video} autoPlay />,
}

/** The PDF's pages as the backend serves them to the phone: one picture per page. */
function useScenePages(on: boolean) {
  const [pages, setPages] = useState<Record<number, string>>({})
  useEffect(() => {
    if (!on) return
    let live = true
    const draw = loadPdfjsDocument(ATTACHMENT_SCENE_PDF_URL, workerSrc).then(
      async ({ document }) => {
        for (let page = 1; page <= document.numPages; page += 1) {
          const canvas = window.document.createElement('canvas')
          await renderPdfjsPage(document, page, canvas, 1.5, 0, 1)
          if (!live) return
          const uri = canvas.toDataURL('image/png')
          setPages((now) => ({ ...now, [page]: uri }))
        }
      },
    )
    busyWhile(draw).catch(noop)
    return () => {
      live = false
    }
  }, [on])
  return (page: number) => (pages[page] ? { uri: pages[page]! } : undefined)
}

/** An agent at work on one of the chat's files, as the socket tells of it. */
function activitySocket(activity: RemoteBrowserAgentActivity): AppNoteSocket {
  return {
    on: <T,>(event: string, handler: (data: T) => void) => {
      if (event !== REMOTE_BROWSER_EVENT.agentActivity) return noop
      return busyTimeout(
        () =>
          handler({
            scope: 'group:thefactory',
            chatKey: getChatContextKey(ATTACHMENT_SCENE_CONTEXT),
            activity,
          } as T),
        50,
      )
    },
  }
}

function PhoneFrame({ label, children }: { label: string; children: ReactNode }) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text.secondary }}>{label}</Text>
      <View
        style={{
          ...PHONE,
          overflow: 'hidden',
          borderRadius: 28,
          borderWidth: 8,
          borderColor: '#111827',
          backgroundColor: theme.surface.base,
        }}
      >
        {children}
      </View>
    </View>
  )
}

function Phones({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal contentContainerStyle={{ gap: 32, padding: 16 }}>
      {children}
    </ScrollView>
  )
}

type SceneViewerProps = {
  kind: SceneKind
  /** Point at it pressed. */
  pointing: boolean
  /** The host points: Point at it is there at all. */
  hostPoints?: boolean
  composer?: AppNote[]
  agentReplies?: AppNote[][]
  drawn?: AppNote[]
  shown?: NotesPanelShown
  panelStart?: NotesPanelState
  panelNotes?: NotesPanelNotes
  initialPlace?: AttachmentPlace
  frame?: AttachedHtmlFrameState
  socket?: AppNoteSocket
  pagesStart?: AttachmentPagesStart
  initialSidebarShown?: boolean
  file?: AttachmentFile
  media?: ChatAttachmentMedia
  /** Chat · notes in the dock; by default it stays on the file. */
  onShowChat?: () => void
  /** Pointing again from a sent note: the notes already sent on the file. */
  earlier?: AttachmentEarlierNotes
}

/** One file in the real viewer, on the fixtures, as a phone shows it: full screen. */
function SceneViewer({
  kind,
  pointing,
  hostPoints = true,
  composer,
  agentReplies,
  drawn,
  shown = 'hidden',
  panelStart,
  panelNotes,
  initialPlace,
  frame,
  socket,
  pagesStart,
  initialSidebarShown,
  file,
  media,
  onShowChat = noop,
  earlier,
}: SceneViewerProps) {
  const images = useImages()
  const pictures = useContext(ScenePictures)
  const sceneKind = kind === 'csv' ? null : kind
  const [notes, setNotes] = useState<AppNote[]>(
    () => composer ?? (sceneKind ? attachmentSceneComposer(sceneKind) : []),
  )
  const [on, setOn] = useState(pointing)
  const replies = useMemo(
    () => agentReplies ?? (sceneKind ? [ATTACHMENT_SCENE_NOTES[sceneKind].agent] : []),
    [agentReplies, sceneKind],
  )
  const attachment = file ?? ATTACHMENT_SCENE_FILES[kind]
  const state = useAttachmentPointing({
    attachment,
    context: ATTACHMENT_SCENE_CONTEXT,
    projectId: '',
    notes,
    onChangeNotes: setNotes,
    agentReplies: replies,
    pointing: on,
    fixedMedia:
      media ??
      (kind === 'image' && pictures.image
        ? { ...ATTACHMENT_SCENE_MEDIA.image, url: pictures.image }
        : ATTACHMENT_SCENE_MEDIA[kind]),
    socket: socket ?? NO_SOCKET,
    ...(initialPlace ? { initialPlace } : {}),
    ...(frame ? { frame } : {}),
    ...(earlier ? { earlier } : {}),
  })
  const input = useMemo(
    () => ({ ...attachmentNotesPanelNotes(state.notes, attachment, panelNotes), phone: true }),
    [panelNotes, state.notes, attachment],
  )
  const panel = useNotesPanel(input, panelStart ?? { ...NOTES_PANEL_START, shown })
  const pageSourceOf = useScenePages(attachment.viewer === 'pages')
  const text = TEXTS[kind]
  return (
    <AttachmentViewer
      pointing={state}
      panel={panel}
      pointingOn={on}
      {...(hostPoints ? { onTogglePointing: () => setOn(!on) } : {})}
      onClose={noop}
      onShowChat={onShowChat}
      notes={notes}
      onChangeNotes={setNotes}
      {...(drawn ? { drawn } : {})}
      html={HTML_HOST}
      renderHtml={(props) => <AttachedHtmlView {...props} />}
      pageSourceOf={pageSourceOf}
      {...(text !== undefined && !file ? { text } : {})}
      videoDurationSec={VIDEO_LENGTH_SEC}
      pictureSourceOf={images.sourceOf}
      {...(initialSidebarShown !== undefined ? { initialSidebarShown } : {})}
      {...(pagesStart ? { pagesStart } : {})}
      {...(attachment.viewer === 'pages' ? { pdfWords: SCENE_PDF_WORDS } : {})}
      onOpenHere={noop}
    />
  )
}

/** Where the welcome page's buttons sit, as the notes on them were made (app-viewport points). */
const WELCOME_BUTTON_BOXES = [
  { x: 32, y: 140, width: 140, height: 32 },
  { x: 180, y: 140, width: 120, height: 32 },
]

/** The attached page as the app's web view would show it, or a page a link led to. */
function welcomePage({ heading, line, buttons }: AttachmentSceneHtmlPage) {
  return function WelcomePage() {
    return (
      <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
        <Text style={{ position: 'absolute', left: 32, top: 40, fontSize: 26, fontWeight: '700' }}>
          {heading}
        </Text>
        <Text style={{ position: 'absolute', left: 32, top: 92, color: '#4b5563' }}>{line}</Text>
        {buttons.map((label, index) => {
          const box = WELCOME_BUTTON_BOXES[index]!
          return (
            <View
              key={label}
              style={{
                position: 'absolute',
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 6,
                borderWidth: 1,
                borderColor: '#9ca3af',
              }}
            >
              <Text>{label}</Text>
            </View>
          )
        })}
      </View>
    )
  }
}

function HtmlPage({ state, children }: { state: AttachmentSceneHtmlState; children: ReactNode }) {
  const Page = useMemo(
    () => welcomePage(ATTACHMENT_SCENE_HTML_PAGES[ATTACHMENT_SCENE_HTML_PAGE_OF[state]]),
    [state],
  )
  return <WebViewFixture.Provider value={() => <Page />}>{children}</WebViewFixture.Provider>
}

function Chat({
  children,
  away,
  openNoteId,
}: {
  children: ReactNode
  away?: AttachmentPointingAway
  openNoteId?: string
}) {
  const viewing = useMemo(
    () => ({ ...VIEWING, ...(away ? { away } : {}), ...(openNoteId ? { openNoteId } : {}) }),
    [away, openNoteId],
  )
  return (
    <MediaHostProvider value={PLAYER}>
      <ChatAttachmentsProvider value={viewing}>{children}</ChatAttachmentsProvider>
    </MediaHostProvider>
  )
}

function Thread({ messages }: { messages: readonly ChatMessageLike[] }) {
  const images = useImages()
  const { videoPoster } = useContext(ScenePictures)
  const videoChat = useMemo(() => attachmentSceneVideoChat(videoPoster), [videoPoster])
  return (
    <AttachmentSceneApi client="mobile">
      <ScrollView contentContainerStyle={{ gap: 12, padding: 12 }}>
        {messages.map((msg, index) => (
          <MessageRow
            key={msg.id ?? index}
            msg={msg}
            globalIndex={index}
            totalMessages={messages.length}
            isThinking={false}
            isLast={index === messages.length - 1}
            prevUserMessagesLen={messages.length}
            enhancedTotalLength={messages.length}
            attachmentImages={images}
            videoAttachments={videoChat}
          />
        ))}
      </ScrollView>
    </AttachmentSceneApi>
  )
}

function WaitingMark({ id, args }: { id: string; args: Record<string, unknown> }) {
  const [selected, setSelected] = useState(true)
  const ask = useMemo(() => attachmentSceneWaitingAsk(id, args), [id, args])
  return (
    <ToolCallCard
      toolCall={{ toolCallId: id, name: 'appNoteMark', arguments: args, awaitingDecision: true }}
      resultType="require_confirmation"
      selectable
      selected={selected}
      onToggleSelect={() => setSelected(!selected)}
      ask={ask}
    />
  )
}

function AgentMarkRow() {
  const mark = ATTACHMENT_SCENE_AGENT_MARK
  return (
    <ToolCallCard
      toolCall={{ toolCallId: 'mark', name: mark.toolName, arguments: mark.args }}
      result={mark.result}
      resultType="success"
      durationMs={2100}
    />
  )
}

function OpenTheFileRow() {
  return (
    <ToolCallCard
      toolCall={{
        toolCallId: 'open',
        name: 'appNoteOpenAttachment',
        arguments: { file: ATTACHMENT_SCENE_PATHS.pdf },
      }}
      result={{ ok: true }}
      resultType="success"
      durationMs={1100}
    />
  )
}

const MADE_FILES = [
  ...new Set(ATTACHMENT_SCENE_MADE.map((note) => (note.source as { file: string }).file)),
]

function GroupedScene({ show }: { show: 'composer' | 'composer-end' | 'sent' | 'agent' }) {
  const images = useImages()
  const [notes, setNotes] = useState<AppNote[]>(() => ATTACHMENT_SCENE_MADE)
  const [text, setText] = useState('')
  if (show === 'composer' || show === 'composer-end')
    return (
      <Chat>
        <PhoneFrame label="The composer: notes grouped by file, numbered in the order made">
          <View style={{ flex: 1 }} />
          <ChatInput
            value={text}
            onChange={setText}
            attachments={MADE_FILES}
            onChangeAttachments={noop}
            appNotes={notes}
            onChangeAppNotes={setNotes}
            onShowNote={noop}
            attachmentImages={images}
            onSend={noop}
          />
        </PhoneFrame>
      </Chat>
    )
  const sent: ChatMessageLike = {
    id: 'sent',
    role: 'user',
    content: 'Before and after the fix, plus the error screen. Same steps.',
    files: MADE_FILES,
    appNotes: ATTACHMENT_SCENE_MADE,
  }
  const made: AppNote[] = [
    { ...ATTACHMENT_SCENE_NOTES.video.agent[0]!, id: 'ag1' },
    {
      ...ATTACHMENT_SCENE_NOTES.video.agent[0]!,
      id: 'ag2',
      comment: 'Still waits here, only less',
      targets: [{ kind: 'moment', timeSec: 11 }],
      source: ATTACHMENT_SCENE_MADE[2]!.source,
    },
  ]
  const agentNotes = made
  const reply: ChatMessageLike = {
    id: 'reply',
    role: 'assistant',
    content: 'Both runs wait on the same call; the fixed one only waits less.',
    appNotes: agentNotes,
  }
  return (
    <Chat>
      <PhoneFrame label={show === 'sent' ? 'A sent message' : 'The agent’s reply'}>
        <Thread messages={show === 'sent' ? [sent] : [sent, reply]} />
      </PhoneFrame>
    </Chat>
  )
}

function SentNoteScene({ note }: { note: AttachmentSceneSentNote }) {
  const pictures = useContext(ScenePictures)
  const opening = attachmentSceneOpening(note)!
  const pointable = attachmentScenePointable(note)
  const open = opening.open
  const panelStart = { ...opening.panel, shown: 'revealed' as const }
  const fileOf: Record<string, SceneKind> = {
    [ATTACHMENT_SCENE_PATHS.image]: 'image',
    [ATTACHMENT_SCENE_PATHS.pdf]: 'pdf',
    [ATTACHMENT_SCENE_PATHS.video]: 'video',
    [ATTACHMENT_SCENE_PATHS.code]: 'code',
  }
  const kind: SceneKind = open.kind === 'attachment' ? (fileOf[open.file] ?? 'pdf') : 'image'
  const picture =
    open.kind === 'picture'
      ? {
          file: attachmentFileOf(open.file, open.title)!,
          media: {
            url: note === 'website' || note === 'app' ? pictures[note] : pictures.overseer,
            expiresAt: FAR_OFF,
          },
        }
      : null
  const place: AttachmentPlace =
    open.kind === 'attachment'
      ? {
          ...(open.timeSec !== undefined ? { timeSec: open.timeSec } : {}),
          ...(open.page !== undefined ? { page: open.page } : {}),
          ...(open.line !== undefined ? { line: open.line } : {}),
        }
      : {}
  return (
    <Chat openNoteId={opening.noteId}>
      <Phones>
        <PhoneFrame label="Back in the chat: the row opened is marked">
          <Thread
            messages={
              note === 'website' ? [attachmentSceneSentNoteOf(note).message] : [SENT, REPLY]
            }
          />
        </PhoneFrame>
        <PhoneFrame label="Tapping a note">
          <SceneViewer
            kind={kind}
            pointing={false}
            hostPoints={pointable}
            composer={[]}
            agentReplies={note === 'agent' ? [REPLY.appNotes ?? []] : []}
            drawn={opening.notes}
            panelStart={panelStart}
            panelNotes={opening.panelNotes}
            initialPlace={place}
            {...(picture ? { file: picture.file, media: picture.media } : {})}
          />
        </PhoneFrame>
      </Phones>
    </Chat>
  )
}

function OpenPageRows() {
  const { running, website, file } = ATTACHMENT_SCENE_OPEN_PAGE
  return (
    <>
      <ToolCallCard
        toolCall={{ toolCallId: running.id, name: 'appNoteOpenPage', arguments: running.args }}
        resultType="running"
      />
      {[website, file].map((call) => (
        <ToolCallCard
          key={call.id}
          toolCall={{ toolCallId: call.id, name: 'appNoteOpenPage', arguments: call.args }}
          result={call.result}
          resultType="success"
          durationMs={1800}
        />
      ))}
    </>
  )
}

function AgentThreadScene({ row }: { row: 'done' | 'waiting' | 'open-page' }) {
  const { theme } = useNativeTheme()
  const images = useImages()
  if (row === 'open-page')
    return (
      <Chat>
        <PhoneFrame label="Open the page">
          <ScrollView contentContainerStyle={{ gap: 10, padding: 12 }}>
            <OpenPageRows />
          </ScrollView>
        </PhoneFrame>
      </Chat>
    )
  return (
    <Chat>
      <PhoneFrame label={row === 'done' ? 'Done' : 'Waiting for your OK'}>
        <ScrollView contentContainerStyle={{ gap: 10, padding: 12 }}>
          <View
            style={{
              alignSelf: 'flex-end',
              maxWidth: '85%',
              padding: 10,
              borderRadius: 14,
              backgroundColor: theme.accent.primary,
            }}
          >
            <Text style={{ color: theme.text.onAccent }}>{ATTACHMENT_SCENE_SENT.content}</Text>
          </View>
          {row === 'waiting' ? (
            <>
              <WaitingMark id="ask-file" args={ATTACHMENT_SCENE_WAITING.file} />
              <WaitingMark id="ask-app" args={ATTACHMENT_SCENE_WAITING.app} />
            </>
          ) : (
            <>
              <OpenTheFileRow />
              <AgentMarkRow />
            </>
          )}
          {row === 'done' ? (
            <MessageRow
              msg={REPLY}
              globalIndex={1}
              totalMessages={2}
              isThinking={false}
              isLast
              prevUserMessagesLen={1}
              enhancedTotalLength={2}
              attachmentImages={images}
            />
          ) : null}
        </ScrollView>
      </PhoneFrame>
    </Chat>
  )
}

const AGENT_ACTIVITY: Record<'pdf' | 'video' | 'html', RemoteBrowserAgentActivity> = {
  pdf: {
    file: ATTACHMENT_SCENE_PATHS.pdf,
    action: 'marking',
    phase: 'start',
    rect: { x: 66, y: 120, width: 220, height: 24, page: 3 },
  },
  video: {
    file: ATTACHMENT_SCENE_PATHS.video,
    action: 'capturing',
    phase: 'start',
    rect: { x: 0, y: 0, width: 720, height: 120, timeSec: 20 },
  },
  html: {
    file: ATTACHMENT_SCENE_PATHS.html,
    action: 'picking',
    phase: 'start',
    label: '“Talk to sales” button',
  },
}

const HTML_FRAME_LABELS: Record<AttachmentSceneHtmlState, string> = {
  'on-file': 'On the file',
  left: 'After a link: left the file',
  'left-unknown': 'A page with no address: left the file',
  'scripts-off': 'On the file',
}

function HtmlScene({ state }: { state: AttachmentSceneHtmlState }) {
  const [runScripts, setRunScripts] = useState(state !== 'scripts-off')
  return (
    <Chat>
      <Phones>
        <PhoneFrame label={HTML_FRAME_LABELS[state]}>
          <HtmlPage state={state}>
            <SceneViewer kind="html" pointing frame={attachmentSceneFrame(state)} />
          </HtmlPage>
        </PhoneFrame>
        <View style={{ width: 320, gap: 12, paddingTop: 40 }}>
          <AttachedHtmlSetting
            setting={{
              runScripts,
              readError: null,
              saveError: null,
              label: 'Run scripts in attached HTML files',
              setRunScripts: async (next) => setRunScripts(next),
            }}
          />
          <AttachedHtmlSetting
            setting={{
              runScripts: null,
              readError: new Error('Settings could not be read. Files show with scripts off.'),
              saveError: null,
              label: 'Run scripts in attached HTML files',
              setRunScripts: async () => {},
            }}
          />
        </View>
      </Phones>
    </Chat>
  )
}

function Tiles({
  paths,
  pointing,
  removable,
  calloutOn,
}: {
  paths: readonly string[]
  pointing: boolean
  removable: boolean
  calloutOn?: string
}) {
  const images = useImages()
  const { videoPoster } = useContext(ScenePictures)
  const videoChat = useMemo(() => attachmentSceneVideoChat(videoPoster), [videoPoster])
  return (
    <AttachmentSceneApi client="mobile">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12 }}>
        {paths.map((path) => {
          const source = images.sourceOf(path)
          const tile = attachmentTileOf(path, { pointing, removable })
          const page = tile.preview === 'pdf' ? images.pageSourceOf?.(path, 1) : undefined
          const props = {
            tile,
            ...(source ? { imageSource: source } : {}),
            ...(page ? { pageSource: page } : {}),
            onOpen: noop,
            ...(pointing ? { onPointAt: noop } : {}),
            ...(removable ? { onRemove: noop } : {}),
            defaultCalloutOpen: path === calloutOn,
          }
          return path === ATTACHMENT_SCENE_PATHS.video ? (
            <ChatVideoTile key={path} {...props} chat={videoChat} />
          ) : (
            <AttachmentTile key={path} {...props} />
          )
        })}
      </View>
    </AttachmentSceneApi>
  )
}

const TILE_PATHS = [
  ATTACHMENT_SCENE_PATHS.image,
  ATTACHMENT_SCENE_PATHS.pdf,
  ATTACHMENT_SCENE_PATHS.html,
  ATTACHMENT_SCENE_PATHS.md,
  ATTACHMENT_SCENE_PATHS.video,
]

function TileScene({
  place,
  playing = false,
}: {
  place: 'sent' | 'composer' | 'signoff'
  playing?: boolean
}) {
  if (playing)
    return (
      <MediaHostProvider value={PLAYING_PLAYER}>
        <PhoneFrame label="Hold the video: it plays, a press pauses it">
          <Tiles
            paths={TILE_PATHS}
            pointing={place !== 'signoff'}
            removable={place === 'composer'}
            calloutOn={ATTACHMENT_SCENE_PATHS.video}
          />
        </PhoneFrame>
      </MediaHostProvider>
    )
  return (
    <Phones>
      <PhoneFrame label="Tap: full screen">
        <Tiles paths={TILE_PATHS} pointing={place !== 'signoff'} removable={place === 'composer'} />
      </PhoneFrame>
      <PhoneFrame label="Hold: the callout">
        <Tiles
          paths={TILE_PATHS}
          pointing={place !== 'signoff'}
          removable={place === 'composer'}
          calloutOn={ATTACHMENT_SCENE_PATHS.pdf}
        />
      </PhoneFrame>
      {place === 'signoff' ? (
        <PhoneFrame label="Sign-off post">
          <OnFixtures routes={ATTACHMENT_SCENE_SIGN_OFF_PHONE_ROUTES}>
            <View style={{ padding: 12 }}>
              <SignOffAttachedFiles
                attachments={ATTACHMENT_SCENE_SIGN_OFF.attached}
                uncited={ATTACHMENT_SCENE_SIGN_OFF.uncited}
                add={{
                  filed: ATTACHMENT_SCENE_SIGN_OFF.filed,
                  onAttach: () => {},
                  defaultOpen: true,
                }}
              />
            </View>
          </OnFixtures>
        </PhoneFrame>
      ) : null}
    </Phones>
  )
}

function PointScene({
  kind,
  step,
}: {
  kind: 'image' | 'video' | 'pdf' | 'html'
  step: 'hover' | 'beside' | 'full' | 'full-pressed' | 'off'
}) {
  if (step === 'hover')
    return (
      <PhoneFrame label="Hold a tile: Point at it before Full screen">
        <Tiles
          paths={[ATTACHMENT_SCENE_PATHS[kind]]}
          pointing
          removable={false}
          calloutOn={ATTACHMENT_SCENE_PATHS[kind]}
        />
      </PhoneFrame>
    )
  return (
    <Chat>
      <HtmlPage state="on-file">
        <PhoneFrame
          label={
            step === 'off'
              ? 'Pointing off: no Point at it'
              : step === 'full-pressed'
                ? 'Point at it pressed: the dock, the file stays'
                : 'Full screen'
          }
        >
          <SceneViewer kind={kind} pointing={step === 'full-pressed'} hostPoints={step !== 'off'} />
        </PhoneFrame>
      </HtmlPage>
    </Chat>
  )
}

const LONG_FILE = attachmentFileOf(ATTACHMENT_SCENE_LONG_PATH)!

function EdgeScene({ edge }: { edge: 'empty' | 'long-name' | 'many' | 'same-second' }) {
  const images = useImages()
  if (edge === 'same-second')
    return (
      <Chat>
        <PhoneFrame label="Three notes at 0:13, one flag">
          <SceneViewer
            kind="video"
            pointing
            composer={ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author !== 'agent')}
            agentReplies={[ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author === 'agent')]}
            initialPlace={{ timeSec: 13 }}
          />
        </PhoneFrame>
      </Chat>
    )
  if (edge === 'empty')
    return (
      <PhoneFrame label="No notes yet">
        <SceneViewer kind="csv" pointing composer={[]} agentReplies={[]} shown="revealed" />
      </PhoneFrame>
    )
  if (edge === 'long-name')
    return (
      <Chat>
        <Phones>
          <PhoneFrame label="The tile and its callout">
            <Tiles
              paths={[ATTACHMENT_SCENE_LONG_PATH]}
              pointing
              removable
              calloutOn={ATTACHMENT_SCENE_LONG_PATH}
            />
          </PhoneFrame>
          <PhoneFrame label="The viewer and the dock">
            <SceneViewer
              kind="pdf"
              pointing
              composer={[]}
              agentReplies={[]}
              file={LONG_FILE}
              media={ATTACHMENT_SCENE_MEDIA.pdf}
            />
          </PhoneFrame>
        </Phones>
      </Chat>
    )
  return (
    <Chat>
      <Phones>
        <PhoneFrame label="Nine notes on three files">
          <ScrollView contentContainerStyle={{ padding: 12 }}>
            <AppNoteRows
              notes={ATTACHMENT_SCENE_MANY}
              onChangeNotes={noop}
              onShowNote={noop}
              pictureSourceOf={images.sourceOf}
            />
          </ScrollView>
        </PhoneFrame>
        <PhoneFrame label="The video’s notes">
          <SceneViewer
            kind="video"
            pointing
            composer={ATTACHMENT_SCENE_MANY}
            agentReplies={[]}
            shown="revealed"
          />
        </PhoneFrame>
      </Phones>
    </Chat>
  )
}

/**
 * The page viewer's tools on the phone. Its pages are the backend's pictures, so Find and the
 * outline (like select and copy, and links) are not there: those states show the strip as it is.
 */
const PDF_TOOLS: Record<
  'find' | 'zoom' | 'page' | 'outline' | 'rotate' | 'tools',
  { start: AttachmentPagesStart; place?: AttachmentPlace; label: string }
> = {
  find: { start: { find: 'annual' }, label: 'Find from the backend’s text: ‹ › step' },
  zoom: { start: { zoom: 1.5 }, label: 'Zoom' },
  page: { start: {}, place: { page: 3 }, label: 'The page box' },
  outline: { start: { outline: true }, label: 'Outline beside Pages' },
  rotate: { start: { rotation: 90 }, label: 'Rotate' },
  tools: { start: { tools: true }, label: 'PDF tools: Find and Outline first' },
}

/** The scene PDF's words and outline, as the backend reads them for the phone. */
const SCENE_PDF_WORDS = new PdfDocumentTextModel(ATTACHMENT_SCENE_PDF_TEXT)

/**
 * After Chat · notes on the phone: the composer with its rows and, over it, the file still pointed
 * at with Show file, which brings the viewer back; Chat · notes in its dock goes to the chat again.
 */
function AwayScene() {
  const images = useImages()
  const [shown, setShown] = useState<'chat' | 'file'>('chat')
  const [notes, setNotes] = useState<AppNote[]>(() => ATTACHMENT_SCENE_NOTES.video.mine)
  const [text, setText] = useState('')
  const away = useMemo(
    () => ({ attachment: ATTACHMENT_SCENE_FILES.video, onShowFile: () => setShown('file') }),
    [],
  )
  return (
    <Chat {...(shown === 'chat' ? { away } : {})}>
      <PhoneFrame
        label={
          shown === 'chat' ? 'Chat · notes: the rows, and Show file' : 'Show file: the file again'
        }
      >
        {shown === 'file' ? (
          <SceneViewer
            kind="video"
            pointing
            composer={notes}
            agentReplies={[]}
            onShowChat={() => setShown('chat')}
          />
        ) : (
          <>
            <View style={{ flex: 1 }} />
            <ChatInput
              value={text}
              onChange={setText}
              attachments={[ATTACHMENT_SCENE_PATHS.video]}
              onChangeAttachments={noop}
              appNotes={notes}
              onChangeAppNotes={setNotes}
              onShowNote={noop}
              attachmentImages={images}
              onSend={noop}
            />
          </>
        )}
      </PhoneFrame>
    </Chat>
  )
}

/** The scene once its drawn pictures are PNG, so every viewer and row starts from them. */
function WithPictures({ children }: { children: ReactNode }) {
  const pictures = useAttachmentScenePictures()
  if (!pictures) return null
  return (
    <ScenePictures.Provider value={pictures}>
      <DesignHostProvider value={FILE_HOST}>{children}</DesignHostProvider>
    </ScenePictures.Provider>
  )
}

/** A recording of the in-app browser: the pages it visited under the scrubber and between the notes. */
function RecordingPagesScene() {
  return (
    <Chat>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
        <PhoneFrame label="Pages visited under the scrubber">
          <SceneViewer
            kind="video"
            pointing
            file={ATTACHMENT_SCENE_RECORDING_FILE}
            composer={ATTACHMENT_SCENE_RECORDING_NOTES}
            agentReplies={[]}
            shown="hidden"
            initialPlace={{ timeSec: 12 }}
          />
        </PhoneFrame>
        <PhoneFrame label="Page lines in the notes">
          <SceneViewer
            kind="video"
            pointing
            file={ATTACHMENT_SCENE_RECORDING_FILE}
            composer={ATTACHMENT_SCENE_RECORDING_NOTES}
            agentReplies={[]}
            shown="revealed"
            initialPlace={{ timeSec: 12 }}
          />
        </PhoneFrame>
      </View>
    </Chat>
  )
}

/** Pointing again from a sent note: the earlier notes faded under Earlier, their marks dimmed. */
function PointAgainScene() {
  const earlier = useMemo(
    () =>
      attachmentEarlierNotes([ATTACHMENT_SCENE_POINT_AGAIN_SENT], ATTACHMENT_SCENE_FILES.html.file),
    [],
  )
  return (
    <Chat>
      <HtmlPage state="on-file">
        <PhoneFrame label="Pointing again: Earlier faded, new notes from 1">
          <SceneViewer
            kind="html"
            pointing
            composer={ATTACHMENT_SCENE_POINT_AGAIN_NEW}
            agentReplies={[]}
            earlier={earlier}
            shown="revealed"
          />
        </PhoneFrame>
      </HtmlPage>
    </Chat>
  )
}

/** The phone's states of pointing at attachments: the shared ones, and the phone's own. */
export type NativeAttachmentSceneState =
  | AttachmentSceneState
  | { scene: 'away' }
  | { scene: 'pdf-tools' }
  | { scene: 'recording-pages' }
  | { scene: 'point-again' }

/** Draws one state of pointing at attachments on native, with the real components on the fixtures. */
export function renderAttachmentPointingNative(fixture: NativeAttachmentSceneState): ReactNode {
  return <WithPictures>{sceneOf(fixture)}</WithPictures>
}

function sceneOf(fixture: NativeAttachmentSceneState): ReactNode {
  switch (fixture.scene) {
    case 'away':
      return <AwayScene />
    case 'recording-pages':
      return <RecordingPagesScene />
    case 'point-again':
      return <PointAgainScene />
    case 'open':
      return (
        <Chat>
          <HtmlPage state="on-file">
            <PhoneFrame
              label={
                fixture.show === 'phone-notes' ? 'Notes slid in' : 'The file, notes tab on the edge'
              }
            >
              <SceneViewer
                key={`${fixture.kind}-${fixture.show}`}
                kind={fixture.kind}
                pointing
                shown={fixture.show === 'phone-notes' ? 'revealed' : 'hidden'}
              />
            </PhoneFrame>
          </HtmlPage>
        </Chat>
      )
    case 'point':
      return (
        <PointScene
          key={`${fixture.kind}-${fixture.step}`}
          kind={fixture.kind}
          step={fixture.step}
        />
      )
    case 'grouped':
      return <GroupedScene key={fixture.show} show={fixture.show} />
    case 'document':
      return (
        <Chat>
          <PhoneFrame label={fixture.sidebar ? 'Sidebar shown' : 'Sidebar hidden'}>
            <SceneViewer
              key={`${fixture.kind}-${fixture.sidebar}`}
              kind={fixture.kind}
              pointing
              initialSidebarShown={fixture.sidebar}
            />
          </PhoneFrame>
        </Chat>
      )
    case 'pdf-tools':
    case 'pdf-viewer': {
      const tool = PDF_TOOLS[fixture.scene === 'pdf-tools' ? 'tools' : fixture.tool]
      return (
        <Chat>
          <PhoneFrame label={tool.label}>
            <SceneViewer
              key={fixture.scene === 'pdf-tools' ? 'tools' : fixture.tool}
              kind="pdf"
              pointing={false}
              pagesStart={tool.start}
              {...(tool.place ? { initialPlace: tool.place } : {})}
            />
          </PhoneFrame>
        </Chat>
      )
    }
    case 'sent-note':
      return <SentNoteScene key={fixture.note} note={fixture.note} />
    case 'agent-thread':
      return <AgentThreadScene key={fixture.row} row={fixture.row} />
    case 'agent-points':
      return (
        <Chat>
          <HtmlPage state="on-file">
            <PhoneFrame label="The agent points at the file">
              <SceneViewer
                key={fixture.kind}
                kind={fixture.kind}
                pointing={false}
                composer={[]}
                socket={activitySocket(AGENT_ACTIVITY[fixture.kind])}
              />
            </PhoneFrame>
          </HtmlPage>
        </Chat>
      )
    case 'html':
      return <HtmlScene key={fixture.state} state={fixture.state} />
    case 'tile':
      return (
        <TileScene
          key={`${fixture.place}-${fixture.playing ?? false}`}
          place={fixture.place}
          playing={fixture.playing ?? false}
        />
      )
    case 'edge':
      return <EdgeScene key={fixture.case} edge={fixture.case} />
  }
}
