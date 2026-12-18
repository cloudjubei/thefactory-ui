import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { ChatAttachmentMedia } from '../../src/headless/api/attachmentMediaApi'
import { useAttachmentPointing } from '../../src/headless/hooks/useAttachmentPointing'
import type {
  AppNote,
  AppNoteSocket,
  AttachmentPlace,
} from '../../src/headless/utils/appNotesTypes'
import { ATTACHED_HTML_SETTING_LABELS } from 'thefactory-tools/constants'
import { attachmentFileOf, attachmentPlaceOf } from '../../src/headless/utils/attachmentPointing'
import type {
  AttachmentFile,
  AttachmentEarlierNotes,
  AttachmentFileNotes,
} from '../../src/headless/utils/attachmentPointingTypes'
import type { AttachedHtmlFrameState } from '../../src/headless/utils/attachedHtmlFrameTypes'
import { attachmentEarlierNotes } from '../../src/headless/utils/attachmentEarlierNotes'
import { NOTES_PANEL_START } from '../../src/headless/utils/notesPanelConstants'
import { sentNoteFileNotes } from '../../src/headless/utils/sentNoteOpening'
import type {
  NotesPanelNotes,
  NotesPanelShown,
  NotesPanelState,
} from '../../src/headless/utils/notesPanelTypes'
import AppNoteRows from '../../src/web/compound/chat/AppNoteRows'
import AttachmentPointingBar from '../../src/web/compound/chat/attachments/AttachmentPointingBar'
import ChatAttachmentTile, {
  ChatVideoTile,
} from '../../src/web/compound/chat/attachments/ChatAttachmentTile'
import type { ChatFileViewing } from '../../src/web/compound/chat/attachments/chatFileViewingTypes'
import { PdfPagesProvider } from '../../src/web/compound/files/PdfPagesContext'
import AttachmentViewer from '../../src/web/compound/chat/attachments/AttachmentViewer'
import type { PdfPageViewerStart } from '../../src/web/compound/files/pdfPageViewerTypes'
import { pdfjsPagesLoader } from '../../src/web/compound/files/pdfjsPagesLoader'
import type { PdfPagesLoader } from '../../src/web/compound/files/pdfPageViewerTypes'
import { loadPdfjsDocument, renderPdfjsPage } from '../../src/web/utils/pdfjsDocument'
import { PdfDocumentModel } from '../../src/headless/utils/PdfDocumentModel'
import type { PdfAnnotationSource } from '../../src/headless/utils/pdfDocumentTypes'
import type { AttachedHtmlFrameHost } from '../../src/headless/utils/attachedHtmlFrameTypes'
import PageBesideChat from '../../src/web/compound/chat/PageBesideChat'
import SentAppNotes from '../../src/web/compound/chat/SentAppNotes'
import SignOffAttachedFiles from '../../src/web/compound/process/SignOffAttachedFiles'
import ToolCallCard from '../../src/web/compound/chat/ToolCall/ToolCallCard'
import { Switch } from '../../src/web/primitives/Switch'
import {
  ATTACHMENT_SCENE_AGENT_ACTIVITY,
  ATTACHMENT_SCENE_AGENT_MARK,
  ATTACHMENT_SCENE_APP_PICTURE_URL,
  ATTACHMENT_SCENE_APP_PLACE,
  ATTACHMENT_SCENE_CODE,
  ATTACHMENT_SCENE_CONTEXT,
  ATTACHMENT_SCENE_CSV,
  ATTACHMENT_SCENE_FILES,
  ATTACHMENT_SCENE_LONG_PATH,
  ATTACHMENT_SCENE_MADE,
  ATTACHMENT_SCENE_MANY,
  ATTACHMENT_SCENE_MARKDOWN,
  ATTACHMENT_SCENE_MEDIA,
  ATTACHMENT_SCENE_NOTES,
  ATTACHMENT_SCENE_OPEN_PAGE,
  ATTACHMENT_SCENE_OVERSEER_PICTURE_URL,
  ATTACHMENT_SCENE_PATHS,
  ATTACHMENT_SCENE_REPLY,
  ATTACHMENT_SCENE_SAME_SECOND,
  ATTACHMENT_SCENE_SIGN_OFF,
  ATTACHMENT_SCENE_WAITING,
  ATTACHMENT_SCENE_WEBSITE_PICTURE_URL,
  attachmentSceneAgentSocket,
  attachmentSceneComposer,
  attachmentSceneFrame,
  attachmentSceneHtmlMedia,
  attachmentSceneOpening,
  attachmentScenePointable,
  attachmentSceneSentNoteOf,
  attachmentSceneVideoChat,
  attachmentSceneWaitingAsk,
  type AttachmentSceneHtmlState,
  type AttachmentSceneSentNote,
  type AttachmentSceneKind,
  type AttachmentSceneShow,
  type AttachmentSceneState,
} from './attachmentPointingFixtures'
import { AttachmentSceneApi } from './attachmentSceneApi'
import {
  ATTACHMENT_SCENE_POINT_AGAIN_NEW,
  ATTACHMENT_SCENE_POINT_AGAIN_SENT,
  ATTACHMENT_SCENE_RECORDING_FILE,
  ATTACHMENT_SCENE_RECORDING_NOTES,
} from './attachmentPart4Fixtures'
import { OnFixtures } from './onFixtures'
import {
  ATTACHMENT_SCENE_SIGN_OFF_ROUTES,
  attachmentScenePictureUrl,
} from './attachmentScenePictures'

type FileKind = AttachmentSceneKind | 'csv'

const PDF_WORKER_URL = new URL(
  '../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href

const LOAD_PAGES = pdfjsPagesLoader(PDF_WORKER_URL)

/** Links laid on the fixture PDF's first page, as a PDF's own would be: one to page 3, one out. */
const SCENE_LINKS: PdfAnnotationSource[] = [
  { subtype: 'Link', rect: [72, 640, 300, 664], dest: [2] },
  { subtype: 'Link', rect: [72, 600, 260, 618], url: 'https://acme.dev/pricing' },
]

/** The fixture PDF through pdf.js, its first page carrying {@link SCENE_LINKS}. */
const LOAD_LINKED_PAGES: PdfPagesLoader = async (url) => {
  const { document } = await loadPdfjsDocument(url, PDF_WORKER_URL)
  const model = new PdfDocumentModel({
    numPages: document.numPages,
    getPage: async (number) => {
      const page = await document.getPage(number)
      return {
        getViewport: (params) => page.getViewport(params),
        getTextContent: () => page.getTextContent(),
        getAnnotations: async () => (number === 1 ? SCENE_LINKS : []),
      }
    },
    getOutline: () => document.getOutline(),
    getDestination: (id) => document.getDestination(id),
    getPageIndex: (ref) => document.getPageIndex(ref),
  })
  return {
    model,
    render: (page, canvas, scale, rotation) =>
      renderPdfjsPage(document, page, canvas, scale, rotation, window.devicePixelRatio || 1),
    destroy: () => void document.loadingTask.destroy().catch(() => {}),
  }
}

const TEXTS: Partial<Record<FileKind, string>> = {
  md: ATTACHMENT_SCENE_MARKDOWN,
  code: ATTACHMENT_SCENE_CODE,
  csv: ATTACHMENT_SCENE_CSV,
}

const SHOWN: Record<AttachmentSceneShow, NotesPanelShown> = {
  beside: 'hidden',
  full: 'hidden',
  revealed: 'revealed',
  pinned: 'pinned',
  phone: 'hidden',
  'phone-notes': 'revealed',
}

const NO_FRAME_HOST: AttachedHtmlFrameHost = {
  reloadKey: 0,
  onFrameEvent: () => {},
  reload: () => {},
}

type ViewerSceneProps = {
  kind: FileKind
  attachment?: AttachmentFile
  /** The file's signed answer, when not the kind's (a note's kept picture). */
  media?: ChatAttachmentMedia
  /** Point at it is offered: never on a note's kept picture. */
  pointable?: boolean
  /** The composer's notes. */
  notes?: AppNote[]
  agent?: AppNote[]
  pointing?: boolean
  fullScreen?: boolean
  shown?: NotesPanelShown
  panelStart?: NotesPanelState
  panelNotes?: NotesPanelNotes
  /** A sent message's notes, drawn instead of the composer's and the agent's. */
  messageNotes?: AttachmentFileNotes
  initialPlace?: AttachmentPlace
  sidebar?: boolean
  pagesStart?: PdfPageViewerStart
  frame?: AttachedHtmlFrameState
  /** Pointing again from a sent note: the notes already sent on the file. */
  earlier?: AttachmentEarlierNotes
  socket?: AppNoteSocket
  loadPages?: PdfPagesLoader
  /** The chat beside the viewer; none draws the viewer alone. */
  chat?: ReactNode
}

function ViewerScene({
  kind,
  attachment = ATTACHMENT_SCENE_FILES[kind],
  media,
  pointable = true,
  notes: start = [],
  agent = [],
  pointing: startPointing = false,
  fullScreen: startFull = false,
  shown = 'hidden',
  panelStart,
  panelNotes,
  messageNotes,
  initialPlace,
  sidebar = true,
  pagesStart,
  frame,
  earlier,
  socket,
  loadPages = LOAD_PAGES,
  chat,
}: ViewerSceneProps) {
  const [notes, setNotes] = useState(start)
  const [on, setOn] = useState(startPointing)
  const [full, setFull] = useState(startFull)
  const [where, setWhere] = useState('')
  const replies = useMemo(() => [agent], [agent])
  const pointing = useAttachmentPointing({
    attachment,
    context: ATTACHMENT_SCENE_CONTEXT,
    projectId: '',
    notes,
    onChangeNotes: setNotes,
    agentReplies: replies,
    pointing: on,
    fixedMedia: media ?? ATTACHMENT_SCENE_MEDIA[kind],
    ...(initialPlace ? { initialPlace } : {}),
    ...(frame ? { frame } : {}),
    ...(socket ? { socket } : {}),
    ...(messageNotes ? { messageNotes } : {}),
    ...(earlier ? { earlier } : {}),
  })
  const bar = (
    <AttachmentPointingBar
      pointing={pointing}
      where={where}
      onClose={() => setOn(false)}
      onBackToFile={() => {}}
      onOpenHere={() => {}}
      placement={full ? 'top' : 'bottom'}
    />
  )
  const text = TEXTS[kind]
  const viewer = (
    <AttachmentViewer
      pointing={pointing}
      pointingOn={on}
      {...(pointable ? { onPointAt: () => setOn(!on) } : {})}
      fullScreen={full}
      onToggleFullScreen={() => setFull(!full)}
      onClose={() => setOn(false)}
      bar={bar}
      notes={notes}
      onChangeNotes={setNotes}
      getPictureUrl={attachmentScenePictureUrl}
      panelStart={panelStart ?? { ...NOTES_PANEL_START, shown }}
      {...(panelNotes ? { panelNotes } : {})}
      onWhere={setWhere}
      htmlHost={NO_FRAME_HOST}
      onOpenHere={() => {}}
      loadPages={loadPages}
      initialSidebar={sidebar}
      {...(text !== undefined ? { text } : {})}
      {...(pagesStart ? { pagesStart } : {})}
    />
  )
  if (full || !chat) return <div className="h-[720px] w-full">{viewer}</div>
  return (
    <div className="h-[720px] w-full">
      <PageBesideChat
        page={viewer}
        chat={
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-3">{chat}</div>
            {on ? bar : null}
            <div className="border-t border-(--border-subtle) p-2">
              <AppNoteRows
                notes={notes}
                onChangeNotes={setNotes}
                getPictureUrl={attachmentScenePictureUrl}
                pictures
              />
              <div className="rounded-md border border-(--border-default) px-3 py-2 text-[13px] text-(--text-muted)">
                Add a message (optional)…
              </div>
            </div>
          </div>
        }
      />
    </div>
  )
}

function ChatThread({ kind }: { kind: FileKind }) {
  const path = ATTACHMENT_SCENE_PATHS[kind]
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="rounded-2xl bg-(--accent-primary) px-3 py-1.5 text-[13px] text-(--text-on-accent)">
        Before and after the fix.
      </div>
      <PdfPagesProvider load={LOAD_PAGES}>
        <ChatAttachmentTile
          path={path}
          viewing={sceneViewing(true)}
          getPreviewUrl={scenePreviewUrl}
        />
      </PdfPagesProvider>
    </div>
  )
}

function OpenScene({ kind, show }: { kind: AttachmentSceneKind; show: AttachmentSceneShow }) {
  return (
    <ViewerScene
      kind={kind}
      notes={attachmentSceneComposer(kind)}
      agent={ATTACHMENT_SCENE_NOTES[kind].agent}
      fullScreen={show === 'full'}
      shown={SHOWN[show]}
      chat={<ChatThread kind={kind} />}
    />
  )
}

const SCENE_PREVIEW_URLS = new Map<string, string>(
  (Object.keys(ATTACHMENT_SCENE_PATHS) as FileKind[]).map((kind) => [
    ATTACHMENT_SCENE_PATHS[kind],
    ATTACHMENT_SCENE_MEDIA[kind].url,
  ]),
)

/** The showcase's stand-in for the host's preview addresses: each fixture file's own. */
const scenePreviewUrl = async (path: string) => SCENE_PREVIEW_URLS.get(path) ?? null

const sceneViewing = (pointing: boolean): ChatFileViewing => ({
  onOpen: () => {},
  ...(pointing ? { pointing: { onPointAt: () => {} } } : {}),
})

function TileRow({
  kinds,
  open,
  pointing,
  removable,
}: {
  kinds: readonly FileKind[]
  open?: FileKind
  pointing: boolean
  removable: boolean
}) {
  const viewing = sceneViewing(pointing)
  const videoChat = useMemo(() => attachmentSceneVideoChat(), [])
  return (
    <AttachmentSceneApi client="web">
      <PdfPagesProvider load={LOAD_PAGES}>
        <div className="flex flex-wrap items-end gap-2 px-4 pb-6 pt-80">
          {kinds.map((kind) => {
            const tile = {
              path: ATTACHMENT_SCENE_PATHS[kind],
              viewing,
              getPreviewUrl: scenePreviewUrl,
              ...(removable ? { onRemove: () => {} } : {}),
              calloutOpen: kind === open,
            }
            return kind === 'video' ? (
              <ChatVideoTile key={kind} {...tile} chat={videoChat} />
            ) : (
              <ChatAttachmentTile key={kind} {...tile} />
            )
          })}
        </div>
      </PdfPagesProvider>
    </AttachmentSceneApi>
  )
}

function PointScene({
  kind,
  step,
}: {
  kind: 'image' | 'video' | 'pdf' | 'html'
  step: 'hover' | 'beside' | 'full' | 'full-pressed' | 'off'
}) {
  if (step === 'hover' || step === 'off')
    return (
      <TileRow
        kinds={['image', 'video', 'pdf', 'html']}
        open={kind}
        pointing={step === 'hover'}
        removable={step === 'off'}
      />
    )
  return (
    <ViewerScene
      kind={kind}
      notes={attachmentSceneComposer(kind)}
      agent={ATTACHMENT_SCENE_NOTES[kind].agent}
      pointing={step !== 'full'}
      fullScreen={step !== 'beside'}
      chat={<ChatThread kind={kind} />}
    />
  )
}

function ScrolledToEnd({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = ref.current?.querySelector<HTMLElement>('[data-testid="app-note-rows-list"]')
    if (!list) return
    list.scrollTop = list.scrollHeight
    list.dispatchEvent(new Event('scroll'))
  }, [])
  return <div ref={ref}>{children}</div>
}

function GroupedScene({ show }: { show: 'composer' | 'composer-end' | 'sent' | 'agent' }) {
  const [notes, setNotes] = useState(ATTACHMENT_SCENE_MADE)
  if (show === 'composer' || show === 'composer-end') {
    const rows = (
      <AppNoteRows
        notes={notes}
        onChangeNotes={setNotes}
        getPictureUrl={attachmentScenePictureUrl}
      />
    )
    return (
      <div className="max-w-[480px] p-4">
        <div className="rounded-md border border-(--border-default) bg-(--surface-base) pb-2">
          {show === 'composer-end' ? <ScrolledToEnd>{rows}</ScrolledToEnd> : rows}
        </div>
      </div>
    )
  }
  const agent = ATTACHMENT_SCENE_MADE.slice(0, 2).map((note, index) => ({
    ...note,
    id: `agent-${index}`,
    author: 'agent' as const,
    comment: index === 0 ? 'Waits on POST /signup here' : 'The error the run ends on',
  }))
  return (
    <div className="flex max-w-[760px] flex-col gap-3 p-4">
      <div className="flex flex-col">
        <SentAppNotes
          notes={ATTACHMENT_SCENE_MADE}
          getPictureUrl={attachmentScenePictureUrl}
          onOpenNote={() => {}}
        />
      </div>
      {show === 'agent' ? (
        <div className="flex flex-col">
          <div className="self-start rounded-2xl border border-(--border-subtle) px-3 py-1.5 text-[13px]">
            Both runs wait on the same call; the fixed one only waits less.
          </div>
          <SentAppNotes
            notes={agent}
            getPictureUrl={attachmentScenePictureUrl}
            align="start"
            onOpenNote={() => {}}
          />
        </div>
      ) : null}
    </div>
  )
}

function DocumentScene({
  kind,
  sidebar,
}: {
  kind: 'pdf' | 'md' | 'code' | 'csv'
  sidebar: boolean
}) {
  const notes = kind === 'csv' ? [] : attachmentSceneComposer(kind)
  const agent = kind === 'csv' ? [] : ATTACHMENT_SCENE_NOTES[kind].agent
  return <ViewerScene kind={kind} notes={notes} agent={agent} sidebar={sidebar} fullScreen />
}

const PDF_STARTS: Record<'find' | 'zoom' | 'page' | 'outline' | 'rotate', PdfPageViewerStart> = {
  find: { find: 'annual' },
  zoom: { scale: 1.5 },
  page: { page: 3 },
  outline: { outline: true },
  rotate: { rotation: 90 },
}

const SENT_NOTE_PICTURE_URLS: Partial<Record<AttachmentSceneSentNote, string>> = {
  overseer: ATTACHMENT_SCENE_OVERSEER_PICTURE_URL,
  app: ATTACHMENT_SCENE_APP_PICTURE_URL,
  website: ATTACHMENT_SCENE_WEBSITE_PICTURE_URL,
}

function SentNoteScene({ note }: { note: AttachmentSceneSentNote }) {
  const opening = attachmentSceneOpening(note)
  if (!opening) return null
  const open = opening.open
  const agent = note === 'agent'
  const sentRows = (
    <div className="flex flex-col">
      <SentAppNotes
        notes={attachmentSceneSentNoteOf(note).message.appNotes ?? []}
        getPictureUrl={attachmentScenePictureUrl}
        align={agent ? 'start' : 'end'}
        onOpenNote={() => {}}
        openNoteId={opening.noteId}
      />
    </div>
  )
  if (open.kind === 'picture') {
    const picture = attachmentFileOf(`${open.file}`, open.title)
    return (
      <ViewerScene
        kind="image"
        {...(picture ? { attachment: picture } : {})}
        media={{
          url: SENT_NOTE_PICTURE_URLS[note] ?? ATTACHMENT_SCENE_OVERSEER_PICTURE_URL,
          expiresAt: '2999-01-01T00:00:00.000Z',
        }}
        pointable={attachmentScenePointable(note)}
        messageNotes={sentNoteFileNotes(opening)}
        panelStart={opening.panel}
        panelNotes={opening.panelNotes}
        chat={sentRows}
      />
    )
  }
  if (open.kind !== 'attachment') return null
  const kind = (Object.keys(ATTACHMENT_SCENE_PATHS) as FileKind[]).find(
    (key) => ATTACHMENT_SCENE_PATHS[key] === open.file,
  )
  if (!kind) return null
  return (
    <ViewerScene
      kind={kind}
      messageNotes={sentNoteFileNotes(opening)}
      panelStart={opening.panel}
      panelNotes={opening.panelNotes}
      initialPlace={attachmentPlaceOf(
        opening.notes.find((one) => one.id === opening.noteId)?.targets[0],
      )}
      chat={sentRows}
    />
  )
}

/**
 * The agent's Mark waiting for the person's OK, its allow toggle on the row as every ask is: on a
 * file it names the file, on the app it names the page the agent has open beside the chat.
 */
function WaitingMark({
  id,
  args,
  appNotePlace,
}: {
  id: string
  args: Record<string, unknown>
  appNotePlace?: string
}) {
  const [selected, setSelected] = useState(true)
  const ask = useMemo(() => attachmentSceneWaitingAsk(id, args), [id, args])
  return (
    <ToolCallCard
      toolCall={{ toolCallId: id, name: 'appNoteMark', arguments: args, approvalId: id } as never}
      resultType="require_confirmation"
      selectable
      selected={selected}
      onToggleSelect={() => setSelected(!selected)}
      ask={ask}
      {...(appNotePlace ? { appNotePlace } : {})}
    />
  )
}

function OpenPageRows() {
  const { running, website, file } = ATTACHMENT_SCENE_OPEN_PAGE
  return (
    <>
      <ToolCallCard
        toolCall={{ id: running.id, name: 'appNoteOpenPage', arguments: running.args } as never}
        resultType="running"
        appNotePlace={ATTACHMENT_SCENE_APP_PLACE}
      />
      {[website, file].map((call) => (
        <ToolCallCard
          key={call.id}
          toolCall={{ id: call.id, name: 'appNoteOpenPage', arguments: call.args } as never}
          resultType="success"
          result={call.result}
          durationMs={1800}
          appNotePlace={ATTACHMENT_SCENE_APP_PLACE}
        />
      ))}
    </>
  )
}

function AgentThreadScene({ row }: { row: 'done' | 'waiting' | 'open-page' }) {
  const { toolName, args, result } = ATTACHMENT_SCENE_AGENT_MARK
  if (row === 'open-page')
    return (
      <div className="flex max-w-[820px] flex-col gap-2 p-4">
        <div className="self-end rounded-2xl bg-(--accent-primary) px-3 py-1.5 text-[13px] text-(--text-on-accent)">
          Where does the attached page lead?
        </div>
        <OpenPageRows />
      </div>
    )
  return (
    <div className="flex max-w-[820px] flex-col gap-2 p-4">
      <div className="self-end rounded-2xl bg-(--accent-primary) px-3 py-1.5 text-[13px] text-(--text-on-accent)">
        Is the annual price the same everywhere?
      </div>
      {row === 'waiting' ? (
        <>
          <WaitingMark id="ask-file" args={ATTACHMENT_SCENE_WAITING.file} />
          <WaitingMark
            id="ask-app"
            args={ATTACHMENT_SCENE_WAITING.app}
            appNotePlace={ATTACHMENT_SCENE_APP_PLACE}
          />
        </>
      ) : (
        <ToolCallCard
          toolCall={{ id: 'm', name: toolName, arguments: args } as never}
          resultType="success"
          result={result}
          durationMs={2600}
        />
      )}
      {row === 'done' ? (
        <div className="flex flex-col">
          <div className="self-start rounded-2xl border border-(--border-subtle) px-3 py-1.5 text-[13px]">
            {ATTACHMENT_SCENE_REPLY.content}
          </div>
          <SentAppNotes
            notes={ATTACHMENT_SCENE_REPLY.appNotes ?? []}
            getPictureUrl={attachmentScenePictureUrl}
            align="start"
            onOpenNote={() => {}}
          />
        </div>
      ) : null}
    </div>
  )
}

function AgentPointsScene({ kind }: { kind: 'pdf' | 'video' | 'html' }) {
  const socket = useMemo(
    () => attachmentSceneAgentSocket(ATTACHMENT_SCENE_AGENT_ACTIVITY[kind]),
    [kind],
  )
  return (
    <ViewerScene
      kind={kind}
      agent={ATTACHMENT_SCENE_NOTES[kind].agent}
      socket={socket}
      chat={<ChatThread kind={kind} />}
    />
  )
}

function HtmlScene({ state }: { state: AttachmentSceneHtmlState }) {
  return (
    <div className="flex flex-col gap-2">
      {state === 'scripts-off' ? (
        <div className="px-4 pt-3">
          <Switch
            checked={false}
            onCheckedChange={() => {}}
            label={ATTACHED_HTML_SETTING_LABELS.runScripts}
          />
        </div>
      ) : null}
      <ViewerScene
        kind="html"
        media={attachmentSceneHtmlMedia(state)}
        notes={attachmentSceneComposer('html')}
        agent={ATTACHMENT_SCENE_NOTES.html.agent}
        pointing
        frame={attachmentSceneFrame(state)}
        chat={<ChatThread kind="html" />}
      />
    </div>
  )
}

function EdgeScene({ edge }: { edge: 'empty' | 'long-name' | 'many' | 'same-second' }) {
  if (edge === 'empty') return <ViewerScene kind="csv" shown="revealed" fullScreen />
  if (edge === 'same-second')
    return (
      <ViewerScene
        kind="video"
        notes={ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author !== 'agent')}
        agent={ATTACHMENT_SCENE_SAME_SECOND.filter((note) => note.author === 'agent')}
        shown="pinned"
        initialPlace={{ timeSec: 13 }}
        fullScreen
      />
    )
  if (edge === 'long-name') {
    const long = attachmentFileOf(ATTACHMENT_SCENE_LONG_PATH)!
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-end gap-2 px-4 pt-72">
          <PdfPagesProvider load={LOAD_PAGES}>
            <ChatAttachmentTile
              path={ATTACHMENT_SCENE_LONG_PATH}
              viewing={sceneViewing(true)}
              getPreviewUrl={async () => ATTACHMENT_SCENE_MEDIA.pdf.url}
              calloutOpen
            />
          </PdfPagesProvider>
        </div>
        <ViewerScene kind="pdf" attachment={long} pointing chat={<div />} />
      </div>
    )
  }
  return <ViewerScene kind="video" notes={ATTACHMENT_SCENE_MANY} shown="revealed" chat={<div />} />
}

function TileScene({
  place,
  playing = false,
}: {
  place: 'sent' | 'composer' | 'signoff'
  playing?: boolean
}) {
  const row = (
    <TileRow
      kinds={['image', 'video', 'pdf', 'md', 'html']}
      open={playing ? 'video' : 'pdf'}
      pointing={place !== 'signoff'}
      removable={place === 'composer'}
    />
  )
  if (place !== 'signoff') return row
  const signOff = ATTACHMENT_SCENE_SIGN_OFF
  return (
    <div className="flex flex-col gap-6">
      {row}
      <OnFixtures routes={ATTACHMENT_SCENE_SIGN_OFF_ROUTES}>
        <PdfPagesProvider load={LOAD_PAGES}>
          <div className="max-w-xl px-4 pb-4">
            <SignOffAttachedFiles
              attachments={signOff.attached}
              uncited={signOff.uncited}
              add={{ filed: signOff.filed, onAttach: () => {}, defaultOpen: true }}
            />
          </div>
        </PdfPagesProvider>
      </OnFixtures>
    </div>
  )
}

/** Every attachment state drawn with the real web components, on the fixed scene data. */
export function renderAttachmentPointingWeb(fixture: AttachmentSceneState): ReactNode | undefined {
  switch (fixture.scene) {
    case 'open':
      return <OpenScene kind={fixture.kind} show={fixture.show} />
    case 'point':
      return <PointScene kind={fixture.kind} step={fixture.step} />
    case 'grouped':
      return <GroupedScene show={fixture.show} />
    case 'document':
      return <DocumentScene kind={fixture.kind} sidebar={fixture.sidebar} />
    case 'pdf-viewer':
      return (
        <ViewerScene
          kind="pdf"
          notes={attachmentSceneComposer('pdf')}
          agent={ATTACHMENT_SCENE_NOTES.pdf.agent}
          pagesStart={PDF_STARTS[fixture.tool]}
          fullScreen
        />
      )
    case 'sent-note':
      return <SentNoteScene note={fixture.note} />
    case 'agent-thread':
      return <AgentThreadScene row={fixture.row} />
    case 'agent-points':
      return <AgentPointsScene kind={fixture.kind} />
    case 'html':
      return <HtmlScene state={fixture.state} />
    case 'edge':
      return <EdgeScene edge={fixture.case} />
    case 'tile':
      return <TileScene place={fixture.place} playing={fixture.playing ?? false} />
    default:
      return undefined
  }
}

/** The PDF viewer's states that are web's alone: its links, and its strip beside the chat. */
export function renderAttachmentPdfWeb(state: 'links' | 'beside-pinned'): ReactNode {
  if (state === 'links')
    return (
      <ViewerScene
        kind="pdf"
        notes={attachmentSceneComposer('pdf')}
        loadPages={LOAD_LINKED_PAGES}
        fullScreen
      />
    )
  return (
    <ViewerScene
      kind="pdf"
      notes={attachmentSceneComposer('pdf')}
      agent={ATTACHMENT_SCENE_NOTES.pdf.agent}
      shown="pinned"
      chat={<ChatThread kind="pdf" />}
    />
  )
}

/**
 * Point at it on a phone (the web client in a narrow window): the file covers the chat, the bar a
 * dock under it with Chat · notes, which shows the chat; a composer row's eye goes back to the file.
 */
function PhonePointScene({ kind }: { kind: 'image' | 'video' | 'pdf' | 'html' }) {
  const [notes, setNotes] = useState(() => attachmentSceneComposer(kind))
  const [on, setOn] = useState(true)
  const [chatShown, setChatShown] = useState(false)
  const [where, setWhere] = useState('')
  const agent = ATTACHMENT_SCENE_NOTES[kind].agent
  const replies = useMemo(() => [agent], [agent])
  const pointing = useAttachmentPointing({
    attachment: ATTACHMENT_SCENE_FILES[kind],
    context: ATTACHMENT_SCENE_CONTEXT,
    projectId: '',
    notes,
    onChangeNotes: setNotes,
    agentReplies: replies,
    pointing: on,
    fixedMedia: ATTACHMENT_SCENE_MEDIA[kind],
  })
  return (
    <div className="relative h-[760px] w-[390px] max-w-full overflow-hidden border border-(--border-default)">
      <PageBesideChat
        compact
        chatShown={chatShown}
        page={
          <AttachmentViewer
            pointing={pointing}
            pointingOn={on}
            onPointAt={() => setOn(!on)}
            fullScreen={false}
            onClose={() => setOn(false)}
            phone
            notes={notes}
            onChangeNotes={setNotes}
            getPictureUrl={attachmentScenePictureUrl}
            onWhere={setWhere}
            htmlHost={NO_FRAME_HOST}
            loadPages={LOAD_PAGES}
          />
        }
        bar={
          on ? (
            <AttachmentPointingBar
              pointing={pointing}
              where={where}
              onClose={() => setOn(false)}
              compact
              noteCount={notes.length}
              onShowChat={() => setChatShown(true)}
            />
          ) : null
        }
        chat={
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <ChatThread kind={kind} />
            </div>
            <div className="border-t border-(--border-subtle) p-2">
              <AppNoteRows
                notes={notes}
                onChangeNotes={setNotes}
                onShowNote={() => setChatShown(false)}
                getPictureUrl={attachmentScenePictureUrl}
                pictures
              />
            </div>
          </div>
        }
      />
    </div>
  )
}

/** Point at it on a phone in the web client: the bar a dock under the file, Chat · notes on it. */
export function renderAttachmentPhonePointWeb(kind: 'image' | 'video' | 'pdf' | 'html'): ReactNode {
  return <PhonePointScene kind={kind} />
}

/** A recording of the in-app browser: the page strip under the scrubber, page lines in the notes, `Mark · Pricing` rows. */
export function renderAttachmentRecordingPagesWeb(): ReactNode {
  return (
    <ViewerScene
      kind="video"
      attachment={ATTACHMENT_SCENE_RECORDING_FILE}
      notes={ATTACHMENT_SCENE_RECORDING_NOTES}
      pointing
      shown="pinned"
      initialPlace={{ timeSec: 12 }}
      chat={<div />}
    />
  )
}

function PointAgainScene() {
  const earlier = useMemo(
    () =>
      attachmentEarlierNotes([ATTACHMENT_SCENE_POINT_AGAIN_SENT], ATTACHMENT_SCENE_FILES.html.file),
    [],
  )
  return (
    <ViewerScene
      kind="html"
      notes={ATTACHMENT_SCENE_POINT_AGAIN_NEW}
      pointing
      shown="pinned"
      earlier={earlier}
      chat={
        <div className="flex flex-col items-end gap-2">
          <div className="rounded-2xl bg-(--accent-primary) px-3 py-1.5 text-[13px] text-(--text-on-accent)">
            {ATTACHMENT_SCENE_POINT_AGAIN_SENT.content}
          </div>
          <SentAppNotes
            notes={ATTACHMENT_SCENE_POINT_AGAIN_SENT.appNotes ?? []}
            getPictureUrl={attachmentScenePictureUrl}
            align="end"
            onOpenNote={() => {}}
            {...(ATTACHMENT_SCENE_POINT_AGAIN_SENT.appNotes?.[0]
              ? { openNoteId: ATTACHMENT_SCENE_POINT_AGAIN_SENT.appNotes[0].id }
              : {})}
          />
        </div>
      }
    />
  )
}

/** Pointing again from a sent note: the new note numbered from 1, the earlier ones faded under Earlier, their marks dimmed. */
export function renderAttachmentPointAgainWeb(): ReactNode {
  return <PointAgainScene />
}
