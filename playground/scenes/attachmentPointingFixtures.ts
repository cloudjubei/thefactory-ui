import type { ChatContext, ReviewEvidenceKind } from '../../src/headless/api/generated'
import type { ChatAttachmentMedia } from '../../src/headless/api/attachmentMediaApi'
import { appNoteGroups } from '../../src/headless/utils/appNoteGroups'
import type { AppNote, AppNoteSocket, AppNoteTarget } from '../../src/headless/utils/appNotesTypes'
import type { RemoteBrowserAgentActivity } from '../../src/headless/utils/remoteBrowserTypes'
import type { ChatVideoAttachments } from '../../src/headless/utils/videoAttachmentTypes'
import { REMOTE_BROWSER_EVENT } from '../../src/headless/utils/remoteBrowserConstants'
import { getChatContextKey } from 'thefactory-tools/utils'
import { ATTACHED_HTML_LOCATION_TYPE } from 'thefactory-tools/constants'
import type { AppNotePage } from 'thefactory-tools/types'
import {
  attachedHtmlFrameStart,
  attachedHtmlNoteSource,
  nextAttachedHtmlFrame,
} from '../../src/headless/utils/attachedHtmlFrame'
import {
  attachmentFileNotes,
  attachmentFileOf,
  attachmentNoteSource,
  attachmentPointingPlace,
  attachmentWhere,
} from '../../src/headless/utils/attachmentPointing'
import { attachmentTileOf } from '../../src/headless/utils/attachmentTile'
import type { AttachmentFile } from '../../src/headless/utils/attachmentPointingTypes'
import type { ChatMessageLike, PendingToolGrant } from '../../src/headless/utils/chatTypes'
import { SIGN_OFF_ATTACHMENTS_TEXT } from '../../src/headless/utils/signOffAttachmentsConstants'
import { ticketUpdateCardFile } from '../../src/headless/utils/ticketUpdateFile'
import type { TicketUpdateCardFile } from '../../src/headless/utils/ticketUpdateTypes'
import { notesPanelView } from '../../src/headless/utils/notesPanel'
import { NOTES_PANEL_START } from '../../src/headless/utils/notesPanelConstants'
import type { NotesPanelShown, NotesPanelState } from '../../src/headless/utils/notesPanelTypes'
import { sentNoteOpening } from '../../src/headless/utils/sentNoteOpening'
import { chatFilePointable, sentNoteChatOpening } from '../../src/headless/utils/chatFileOpening'
import { CHECKOUT_VIDEO_URL } from './videoTimelineFixtures'

/**
 * The scenes' stand-in for the bridge the backend serves an attached HTML file with: it answers the
 * host's `overseer:locate` with where each named element sits in the frame, as the real one does.
 */
const ATTACHMENT_SCENE_HTML_BRIDGE = `addEventListener('message', function (event) {
  var data = event.data
  if (event.source !== parent || !data || data.type !== 'overseer:locate') return
  var rects = (data.payload.selectors || []).map(function (selector) {
    var element = document.querySelector(selector)
    if (!element) return null
    var box = element.getBoundingClientRect()
    return { x: box.x, y: box.y, width: box.width, height: box.height }
  })
  parent.postMessage({ overseerBridgeResponse: true, id: data.id, ok: true, result: { title: document.title, path: '/', rects: rects } }, '*')
})`

const ATTACHMENT_SCENE_HTML_STYLE =
  'body{margin:0;font-family:system-ui,sans-serif}main{padding:32px}p{color:#4b5563}button{font:inherit;padding:6px 20px;border:1px solid #9ca3af;border-radius:6px;background:#fff}'

/** A fixture page served as an attached HTML file is: its words, its style and the bridge. */
function attachmentSceneHtmlUrl(body: string): string {
  return `data:text/html;charset=utf-8,${encodeURIComponent(
    `<!doctype html><style>${ATTACHMENT_SCENE_HTML_STYLE}</style><main>${body}</main><script>${ATTACHMENT_SCENE_HTML_BRIDGE}</script>`,
  )}`
}

/** A page the scenes' HTML file shows or goes to: its heading, its line and its buttons. */
export type AttachmentSceneHtmlPage = { heading: string; line: string; buttons: readonly string[] }

/**
 * The pages of the HTML scenes: the file itself, the page its link went to (which prints its own
 * address), and a page that says nothing of where it is.
 */
export const ATTACHMENT_SCENE_HTML_PAGES: Record<
  'file' | 'left' | 'left-unknown',
  AttachmentSceneHtmlPage
> = {
  file: {
    heading: 'Ship faster',
    line: 'Welcome v2',
    buttons: ['Start free trial', 'Talk to sales'],
  },
  left: { heading: 'Sign up', line: 'acme.dev/signup', buttons: ['Create account'] },
  'left-unknown': {
    heading: 'Welcome back',
    line: 'Pick up where you left off.',
    buttons: ['Continue'],
  },
}

/** Which page each HTML state's frame shows. */
export const ATTACHMENT_SCENE_HTML_PAGE_OF: Record<
  AttachmentSceneHtmlState,
  keyof typeof ATTACHMENT_SCENE_HTML_PAGES
> = { 'on-file': 'file', left: 'left', 'left-unknown': 'left-unknown', 'scripts-off': 'file' }

function attachmentSceneHtmlBody({ heading, line, buttons }: AttachmentSceneHtmlPage): string {
  return `<h1>${heading}</h1><p>${line}</p>${buttons.map((label) => `<button>${label}</button>`).join(' ')}`
}

/** The HTML file's size as the backend tells it, for the viewer's header. */
const ATTACHMENT_SCENE_HTML_SIZE = 9_216

/** What the HTML file's frame shows in each state: the file, or the page it went to. */
export function attachmentSceneHtmlMedia(state: AttachmentSceneHtmlState): ChatAttachmentMedia {
  return {
    url: attachmentSceneHtmlUrl(
      attachmentSceneHtmlBody(ATTACHMENT_SCENE_HTML_PAGES[ATTACHMENT_SCENE_HTML_PAGE_OF[state]]),
    ),
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: ATTACHMENT_SCENE_HTML_SIZE,
  }
}

/** The kinds of file every attachment board shows, by the names the boards use. */
export type AttachmentSceneKind = 'image' | 'pdf' | 'md' | 'code' | 'html' | 'video'

/** Where the viewer is and how its notes panel stands (decision eafbbdaa). */
export type AttachmentSceneShow =
  | 'beside'
  | 'full'
  | 'revealed'
  | 'pinned'
  | 'phone'
  | 'phone-notes'

/**
 * An attached HTML file's page: on the file, after a link to an address it reported, after it went
 * to a page that reported none, or on the file with its scripts off.
 */
export type AttachmentSceneHtmlState = 'on-file' | 'left' | 'left-unknown' | 'scripts-off'

/**
 * One showcase state of pointing at attachments, as the fixtures describe it: the view lanes draw
 * each with the real components, from the same fixed data, on web and native.
 */
export type AttachmentSceneState =
  | { scene: 'open'; kind: AttachmentSceneKind; show: AttachmentSceneShow }
  | {
      scene: 'point'
      kind: 'image' | 'video' | 'pdf' | 'html'
      step: 'hover' | 'beside' | 'full' | 'full-pressed' | 'off'
    }
  | { scene: 'grouped'; show: 'composer' | 'composer-end' | 'sent' | 'agent' }
  | { scene: 'document'; kind: 'pdf' | 'md' | 'code' | 'csv'; sidebar: boolean }
  | { scene: 'pdf-viewer'; tool: 'find' | 'zoom' | 'page' | 'outline' | 'rotate' }
  | {
      scene: 'sent-note'
      note: AttachmentSceneSentNote
      device: 'desk' | 'phone'
    }
  | { scene: 'agent-thread'; row: 'done' | 'waiting' | 'open-page' }
  | { scene: 'agent-points'; kind: 'pdf' | 'video' | 'html' }
  | { scene: 'html'; state: AttachmentSceneHtmlState; device: 'desk' | 'phone' }
  | { scene: 'tile'; place: 'sent' | 'composer' | 'signoff'; playing?: boolean }
  | {
      scene: 'edge'
      case: 'empty' | 'long-name' | 'many' | 'same-second'
      device: 'desk' | 'phone'
    }

export const ATTACHMENT_SCENE_CONTEXT: ChatContext = { type: 'GROUP', groupId: 'thefactory' }

const DIR = '.factory/attachments/7f3a9c1d0b7e'

const ATTACHMENT_SCENE_AGENT_DELAY_MS = 50

/** Each kind's file, as the chat stores it. */
export const ATTACHMENT_SCENE_PATHS: Record<AttachmentSceneKind | 'csv', string> = {
  image: `${DIR}/0a1b2c-checkout-error.png`,
  pdf: `${DIR}/0a1b2d-pricing-spec.pdf`,
  md: `${DIR}/0a1b2e-pricing-notes.md`,
  code: `${DIR}/0a1b2f-annual.ts`,
  html: `${DIR}/0a1b30-welcome-v2.html`,
  video: `${DIR}/0a1b31-signup-run.mp4`,
  csv: `${DIR}/0a1b32-seats.csv`,
}

/** Each kind's file as the viewer and notes name it. */
export const ATTACHMENT_SCENE_FILES = Object.fromEntries(
  Object.entries(ATTACHMENT_SCENE_PATHS).map(([kind, path]) => [kind, attachmentFileOf(path)!]),
) as Record<AttachmentSceneKind | 'csv', AttachmentFile>

/** The PDF the page viewer opens: four pages, an outline of two entries. */
export const ATTACHMENT_SCENE_PDF_URL = new URL('./assets/pricing-spec.pdf', import.meta.url).href

/** That PDF's first page as the backend draws it for `page=1` (tools `documentPagePicture`). */
export const ATTACHMENT_SCENE_PDF_PAGE_URL = new URL(
  './assets/pricing-spec.page-1.png',
  import.meta.url,
).href

/** A drawn checkout error, 1280 × 800, standing in for the attached screenshot. */
export const ATTACHMENT_SCENE_IMAGE_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800"><rect width="1280" height="800" fill="#f4f6f9"/><rect x="240" y="120" width="800" height="560" rx="16" fill="#fff" stroke="#d1d5db"/><text x="300" y="200" font-size="40" font-family="sans-serif" fill="#111827">Checkout</text><rect x="300" y="250" width="680" height="72" rx="10" fill="#fde8eb" stroke="#e4445a"/><text x="330" y="296" font-size="26" font-family="sans-serif" fill="#c22f45">Your card was declined</text><rect x="300" y="560" width="680" height="72" rx="10" fill="#0073ea"/><text x="580" y="606" font-size="28" font-family="sans-serif" fill="#fff">Pay</text></svg>',
)}`

/** The Overseer › Stories page as the note on it was picked, standing in for its kept picture. */
export const ATTACHMENT_SCENE_OVERSEER_PICTURE_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 550" width="880" height="550"><rect width="880" height="550" fill="#f8fafc"/><rect width="880" height="44" fill="#0f172a"/><text x="24" y="28" font-size="16" font-family="sans-serif" fill="#fff">Overseer · Stories</text><rect x="176" y="51" width="196" height="35" rx="4" fill="none" stroke="#0073ea" stroke-width="3"/><text x="184" y="75" font-size="18" font-family="sans-serif" fill="#111827">Point at attached fi…</text><rect x="176" y="110" width="520" height="12" fill="#e5e7eb"/><rect x="176" y="134" width="420" height="12" fill="#e5e7eb"/></svg>',
)}`

/** The Acme app's checkout page as the note on it was made, standing in for its kept picture. */
export const ATTACHMENT_SCENE_APP_PICTURE_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 550" width="880" height="550"><rect width="880" height="550" fill="#ffffff"/><rect width="880" height="52" fill="#4f46e5"/><text x="24" y="33" font-size="18" font-weight="700" font-family="sans-serif" fill="#fff">Acme</text><text x="48" y="112" font-size="30" font-weight="700" font-family="sans-serif" fill="#111827">Checkout</text><rect x="48" y="140" width="784" height="96" rx="8" fill="#f9fafb" stroke="#e5e7eb"/><text x="72" y="182" font-size="18" font-family="sans-serif" fill="#111827">Team plan · annual</text><text x="72" y="214" font-size="16" font-family="sans-serif" fill="#6b7280">12 seats</text><text x="700" y="198" font-size="22" font-weight="700" font-family="sans-serif" fill="#111827">$1,440</text><rect x="48" y="268" width="784" height="44" rx="6" fill="#fff" stroke="#d1d5db"/><text x="64" y="296" font-size="16" font-family="sans-serif" fill="#9ca3af">Card number</text><rect x="632" y="440" width="200" height="52" rx="8" fill="#4f46e5"/><text x="700" y="472" font-size="18" font-family="sans-serif" fill="#fff">Pay</text><rect x="44" y="136" width="792" height="104" rx="10" fill="none" stroke="#0073ea" stroke-width="3"/></svg>',
)}`

/** The sign-up run's first frame, standing in for the poster its digest made. */
export const ATTACHMENT_SCENE_VIDEO_POSTER_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><rect width="1280" height="720" fill="#f8fafc"/><rect width="1280" height="64" fill="#4f46e5"/><text x="40" y="42" font-size="26" font-weight="700" font-family="sans-serif" fill="#fff">Acme</text><text x="440" y="200" font-size="52" font-weight="700" font-family="sans-serif" fill="#111827">Sign up</text><rect x="440" y="250" width="400" height="56" rx="8" fill="#fff" stroke="#d1d5db" stroke-width="2"/><rect x="440" y="330" width="400" height="56" rx="8" fill="#fff" stroke="#d1d5db" stroke-width="2"/><rect x="440" y="420" width="400" height="60" rx="8" fill="#4f46e5"/><text x="560" y="459" font-size="24" font-family="sans-serif" fill="#fff">Create account</text></svg>',
)}`

export const ATTACHMENT_SCENE_MARKDOWN = [
  '# Pricing notes',
  '',
  'Annual plans are billed once a year, at ten months of the monthly price.',
  '',
  '## Plans',
  '',
  '| Plan | Monthly | Annual |',
  '| --- | ---: | ---: |',
  '| Team | $12 | $120 |',
  '| Business | $24 | $240 |',
  '',
  '- Seats count monthly',
  '- Trials are free for 14 days',
  '',
  '## Checkout',
  '',
  'Annual plans are billed at $144 at checkout: the same as the code.',
].join('\n')

export const ATTACHMENT_SCENE_CODE = [
  "import { MONTHLY_SEAT_PRICE } from './prices'",
  '',
  '/** Months an annual seat is charged for. */',
  'export const ANNUAL_MONTHS = 12',
  '',
  '/**',
  ' * The price of one seat for a year.',
  ' * Annual plans cost ten months of the monthly price.',
  ' */',
  'export function annualSeatPrice(): number {',
  '  const monthly = MONTHLY_SEAT_PRICE',
  '  // ten months, not twelve',
  '  return monthly * ANNUAL_MONTHS',
  '}',
].join('\n')

export const ATTACHMENT_SCENE_CSV = ['plan,seats,annual', 'Team,12,120', 'Business,40,240'].join(
  '\n',
)

/** The signed answers the viewers start from: no backend in the showcase. */
export const ATTACHMENT_SCENE_MEDIA: Record<AttachmentSceneKind | 'csv', ChatAttachmentMedia> = {
  image: { url: ATTACHMENT_SCENE_IMAGE_URL, expiresAt: '2999-01-01T00:00:00.000Z', size: 188_416 },
  pdf: {
    url: ATTACHMENT_SCENE_PDF_URL,
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: 421_888,
    pages: Array.from({ length: 4 }, () => ({ width: 612, height: 792 })),
  },
  md: {
    url: `data:text/plain;charset=utf-8,${encodeURIComponent(ATTACHMENT_SCENE_MARKDOWN)}`,
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: 2_048,
    lineCount: ATTACHMENT_SCENE_MARKDOWN.split('\n').length,
  },
  code: {
    url: `data:text/plain;charset=utf-8,${encodeURIComponent(ATTACHMENT_SCENE_CODE)}`,
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: 1_024,
    lineCount: ATTACHMENT_SCENE_CODE.split('\n').length,
  },
  csv: {
    url: `data:text/plain;charset=utf-8,${encodeURIComponent(ATTACHMENT_SCENE_CSV)}`,
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: 180,
    lineCount: 3,
  },
  html: {
    url: attachmentSceneHtmlUrl(attachmentSceneHtmlBody(ATTACHMENT_SCENE_HTML_PAGES.file)),
    expiresAt: '2999-01-01T00:00:00.000Z',
    size: ATTACHMENT_SCENE_HTML_SIZE,
  },
  video: { url: CHECKOUT_VIDEO_URL, expiresAt: '2999-01-01T00:00:00.000Z', size: 2_202_010 },
}

const PICTURE_DIR = '.factory/attachments/scene-pictures'

/**
 * Where the backend keeps a note's picture (the crop of its area, its frame, the whole frame
 * without an area, or its page's area) for a note on an image, a video or a PDF; none for lines
 * and HTML elements, which read as their words. Pure.
 */
export function attachmentScenePicturePath(note: AppNote): string | undefined {
  const target = note.targets[0]
  if (note.source?.kind !== 'attachment' || !target) return undefined
  const name = note.source.file.split('/').at(-1)
  const boxOf = ({
    x,
    y,
    width,
    height,
  }: {
    x: number
    y: number
    width: number
    height: number
  }) => `${x}-${y}-${width}-${height}`
  if (target.kind === 'moment')
    return `${PICTURE_DIR}/${name}-t${target.timeSec}${target.rect ? `-${boxOf(target.rect)}` : ''}.png`
  if (target.kind !== 'area') return undefined
  return `${PICTURE_DIR}/${name}-p${target.page ?? 0}-${boxOf(target.rect)}.png`
}

/** A fixture note with the picture the backend keeps of it. Pure. */
const pictured = (note: AppNote): AppNote => {
  const screenshotFile = attachmentScenePicturePath(note)
  return screenshotFile ? { ...note, screenshotFile } : note
}

const at = (
  kind: AttachmentSceneKind | 'csv',
  id: string,
  comment: string,
  target: AppNoteTarget,
  agent = false,
): AppNote => {
  const file = ATTACHMENT_SCENE_FILES[kind]
  return pictured({
    id,
    projectId: '',
    comment,
    targets: [target],
    source: { kind: 'attachment', file: file.file, media: file.media, title: file.title },
    kind: target.kind === 'element' ? 'pick' : 'mark',
    ...(agent ? { author: 'agent' as const } : {}),
  })
}

const box = (
  x: number,
  y: number,
  width: number,
  height: number,
  space: 'media-px' | 'page-pt' | 'app-viewport',
) => ({
  x,
  y,
  width,
  height,
  space,
})

/** The person's notes on each kind of file, then the agent's, as the round-3 boards show them. */
export const ATTACHMENT_SCENE_NOTES: Record<
  AttachmentSceneKind,
  { mine: AppNote[]; agent: AppNote[] }
> = {
  image: {
    mine: [
      at('image', 'i1', 'This banner covers the Pay button', {
        kind: 'area',
        rect: box(300, 250, 680, 72, 'media-px'),
      }),
    ],
    agent: [
      at(
        'image',
        'ia',
        'Pay stays enabled after the error',
        { kind: 'area', rect: box(300, 560, 680, 72, 'media-px') },
        true,
      ),
    ],
  },
  pdf: {
    mine: [
      at('pdf', 'p1', 'Annual $120 here, $144 on page 3', {
        kind: 'area',
        page: 2,
        rect: box(66, 120, 220, 24, 'page-pt'),
      }),
    ],
    agent: [
      at(
        'pdf',
        'pa',
        '$144 here: twelve months, not ten',
        { kind: 'area', page: 3, rect: box(66, 120, 220, 24, 'page-pt') },
        true,
      ),
    ],
  },
  md: {
    mine: [
      at('md', 'm1', 'Matches the PDF, not the code', {
        kind: 'lines',
        startLine: 9,
        endLine: 9,
        quote: '| Team | $12 | $120 |',
      }),
    ],
    agent: [
      at(
        'md',
        'ma',
        'Says $144: same as the code',
        {
          kind: 'lines',
          startLine: 17,
          endLine: 17,
          quote: 'Annual plans are billed at $144 at checkout: the same as the code.',
        },
        true,
      ),
    ],
  },
  code: {
    mine: [
      at('code', 'c1', 'Comment says ten months, code charges twelve', {
        kind: 'lines',
        startLine: 10,
        endLine: 14,
        quote: ATTACHMENT_SCENE_CODE.split('\n').slice(9, 14).join('\n'),
      }),
    ],
    agent: [
      at(
        'code',
        'ca',
        'Should be 10 for the annual price',
        {
          kind: 'lines',
          startLine: 4,
          endLine: 4,
          quote: 'export const ANNUAL_MONTHS = 12',
          selection: 'ANNUAL_MONTHS',
        },
        true,
      ),
    ],
  },
  html: {
    mine: [
      at('html', 'h1', 'Should say Try it free', {
        kind: 'element',
        selector: 'main > button:nth-of-type(1)',
        outerHtml: '<button>Start free trial</button>',
        rect: box(32, 140, 140, 32, 'app-viewport'),
      }),
    ],
    agent: [
      at(
        'html',
        'ha',
        'Duplicates the nav link',
        {
          kind: 'element',
          selector: 'main > button:nth-of-type(2)',
          outerHtml: '<button>Talk to sales</button>',
          rect: box(180, 140, 120, 32, 'app-viewport'),
        },
        true,
      ),
    ],
  },
  video: {
    mine: [
      at('video', 'v1', 'Spinner never stops here', { kind: 'moment', timeSec: 13 }),
      at('video', 'v2', 'Error toast hidden behind the header', {
        kind: 'moment',
        timeSec: 15,
        rect: box(0, 0, 720, 120, 'media-px'),
      }),
    ],
    agent: [
      at('video', 'va', 'One second wait after Create', { kind: 'moment', timeSec: 9 }, true),
    ],
  },
}

/** Notes the composer holds on other files, for the panel's "on other files" line. */
const OTHER_FILES: AppNote[] = [
  ATTACHMENT_SCENE_NOTES.image.mine[0]!,
  ATTACHMENT_SCENE_NOTES.code.mine[0]!,
  ATTACHMENT_SCENE_NOTES.md.mine[0]!,
]

/** The composer's notes while a file is open: that file's, and three on other files. */
export function attachmentSceneComposer(kind: AttachmentSceneKind): AppNote[] {
  return [
    ...ATTACHMENT_SCENE_NOTES[kind].mine,
    ...OTHER_FILES.filter((note) => !ATTACHMENT_SCENE_NOTES[kind].mine.includes(note)),
  ]
}

const SHOWN: Record<AttachmentSceneShow, NotesPanelShown> = {
  beside: 'hidden',
  full: 'hidden',
  revealed: 'revealed',
  pinned: 'pinned',
  phone: 'hidden',
  'phone-notes': 'revealed',
}

/** The notes panel a file's viewer shows in each decided state. */
export function attachmentScenePanel(kind: AttachmentSceneKind, show: AttachmentSceneShow) {
  const notes = attachmentFileNotes(
    attachmentSceneComposer(kind),
    [ATTACHMENT_SCENE_NOTES[kind].agent],
    ATTACHMENT_SCENE_FILES[kind].file,
  )
  const state: NotesPanelState = { ...NOTES_PANEL_START, shown: SHOWN[show] }
  return {
    notes,
    state,
    view: notesPanelView(state, {
      mine: notes.mine,
      agent: notes.agent,
      elsewhere: notes.elsewhere,
      phone: show === 'phone' || show === 'phone-notes',
    }),
  }
}

const OVERSEER_NOTE: AppNote = {
  id: 'o',
  projectId: '',
  comment: 'Long titles are cut off; show two lines',
  targets: [
    {
      kind: 'element',
      selector: '[data-testid="story-title"]',
      outerHtml: '<h2 data-testid="story-title">Point at attached files…</h2>',
    },
  ],
  source: { kind: 'overseer', path: '/stories', title: 'Stories' },
  kind: 'pick',
  screenshotFile: `${DIR}/0a1b40-note.png`,
}

const APP_NOTE: AppNote = {
  id: 'n',
  projectId: 'acme',
  comment: 'Show the monthly price next to the annual one',
  targets: [{ kind: 'area', rect: box(44, 136, 792, 104, 'app-viewport') }],
  source: { kind: 'app', url: '/checkout', title: 'Checkout' },
  kind: 'mark',
  screenshotFile: `${DIR}/0a1b42-note.png`,
}

/** A website page with no project behind it, as a note's kept picture shows it (Sign up). */
export const ATTACHMENT_SCENE_WEBSITE_PICTURE_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 550" width="880" height="550"><rect width="880" height="550" fill="#ffffff"/><text x="48" y="96" font-size="40" font-weight="700" font-family="sans-serif" fill="#111827">Sign up</text><text x="48" y="140" font-size="18" font-family="sans-serif" fill="#4b5563">Start your team’s trial</text><rect x="48" y="180" width="360" height="44" rx="6" fill="#fff" stroke="#d1d5db"/><rect x="48" y="244" width="360" height="44" rx="6" fill="#fff" stroke="#d1d5db"/><rect x="48" y="316" width="180" height="44" rx="6" fill="#e5e7eb"/><text x="76" y="344" font-size="18" font-family="sans-serif" fill="#6b7280">Create account</text><rect x="44" y="312" width="188" height="52" rx="8" fill="none" stroke="#0073ea" stroke-width="3"/></svg>',
)}`

/**
 * A note made on a website no project holds (an attached HTML file's link went there, in a group
 * chat): it has no page to open, so it opens its kept picture.
 */
const WEBSITE_NOTE: AppNote = {
  id: 'w',
  projectId: '',
  comment: 'Reads disabled; make it the main button',
  targets: [
    {
      kind: 'element',
      selector: 'button',
      outerHtml: '<button>Create account</button>',
    },
  ],
  source: { kind: 'website', url: 'https://acme.dev/signup', title: 'Sign up' },
  kind: 'pick',
  screenshotFile: `${DIR}/0a1b41-note.png`,
}

/** A person's sent message with one note on a website no project holds. */
export const ATTACHMENT_SCENE_SENT_WEBSITE: ChatMessageLike = {
  id: 'u2',
  role: 'user',
  content: 'The button the attached page leads to',
  completedAt: '2026-12-11T10:46:00.000Z',
  appNotes: [WEBSITE_NOTE],
}

/** The sent notes the scenes open, by the names the scenes use. */
export type AttachmentSceneSentNote =
  | 'overseer'
  | 'app'
  | 'image'
  | 'website'
  | 'pdf'
  | 'video'
  | 'code'
  | 'agent'

/** A person's sent message with notes on Overseer, the app, an image, a PDF, a video and code (in that order). */
export const ATTACHMENT_SCENE_SENT: ChatMessageLike = {
  id: 'u1',
  role: 'user',
  content: 'Is the annual price the same everywhere?',
  completedAt: '2026-12-11T10:42:00.000Z',
  files: [
    ATTACHMENT_SCENE_PATHS.image,
    ATTACHMENT_SCENE_PATHS.pdf,
    ATTACHMENT_SCENE_PATHS.video,
    ATTACHMENT_SCENE_PATHS.code,
  ],
  appNotes: [
    OVERSEER_NOTE,
    APP_NOTE,
    { ...ATTACHMENT_SCENE_NOTES.image.mine[0]!, id: 'i' },
    { ...ATTACHMENT_SCENE_NOTES.pdf.mine[0]!, id: 'p' },
    { ...ATTACHMENT_SCENE_NOTES.video.mine[0]!, id: 'v' },
    { ...ATTACHMENT_SCENE_NOTES.code.mine[0]!, id: 'c' },
  ],
}

/** The agent's reply with its note on the PDF. */
export const ATTACHMENT_SCENE_REPLY: ChatMessageLike = {
  id: 'a1',
  role: 'assistant',
  content: 'Not quite. I marked where it differs.',
  completedAt: '2026-12-11T10:44:00.000Z',
  appNotes: [{ ...ATTACHMENT_SCENE_NOTES.pdf.agent[0]!, id: 'a' }],
}

/** Notes made on two runs of a video and the error picture, in the order made (decision e7af4d45). */
export const ATTACHMENT_SCENE_MADE: AppNote[] = [
  { ...ATTACHMENT_SCENE_NOTES.video.mine[0]! },
  { ...ATTACHMENT_SCENE_NOTES.image.mine[0]!, comment: 'The error this run ends on' },
  pictured({
    ...ATTACHMENT_SCENE_NOTES.video.mine[0]!,
    id: 'v3',
    comment: 'Same step: moves on after 1 s',
    targets: [{ kind: 'moment', timeSec: 12 }],
    source: {
      kind: 'attachment',
      file: `${DIR}/0a1b33-signup-run-fixed.mp4`,
      media: 'video',
      title: 'signup-run-fixed.mp4',
    },
  }),
  { ...ATTACHMENT_SCENE_NOTES.video.mine[1]! },
]

/** The groups each grouped state shows. */
export const attachmentSceneGroups = () => appNoteGroups(ATTACHMENT_SCENE_MADE)

const SENT_NOTE_AT: Record<
  AttachmentSceneSentNote,
  { message: ChatMessageLike; id: string; time: string }
> = {
  overseer: { message: ATTACHMENT_SCENE_SENT, id: 'o', time: '10:42' },
  app: { message: ATTACHMENT_SCENE_SENT, id: 'n', time: '10:42' },
  image: { message: ATTACHMENT_SCENE_SENT, id: 'i', time: '10:42' },
  website: { message: ATTACHMENT_SCENE_SENT_WEBSITE, id: 'w', time: '10:46' },
  pdf: { message: ATTACHMENT_SCENE_SENT, id: 'p', time: '10:42' },
  video: { message: ATTACHMENT_SCENE_SENT, id: 'v', time: '10:42' },
  code: { message: ATTACHMENT_SCENE_SENT, id: 'c', time: '10:42' },
  agent: { message: ATTACHMENT_SCENE_REPLY, id: 'a', time: '10:44' },
}

/** The message a scene's sent note is on, and its id. */
export function attachmentSceneSentNoteOf(note: AttachmentSceneSentNote) {
  const { message, id } = SENT_NOTE_AT[note]
  return { message, id }
}

/** What opening each sent note does (decision 9d3158b3). */
export function attachmentSceneOpening(note: AttachmentSceneSentNote) {
  const { message, id, time } = SENT_NOTE_AT[note]
  if (note === 'agent')
    return sentNoteOpening(message, id, time, ATTACHMENT_SCENE_SENT.appNotes ?? [])
  return sentNoteOpening(message, id, time)
}

/**
 * Whether the viewer a sent note opens offers Point at it: a file does, a note's kept picture
 * never (you point at the source, not at a note's picture).
 */
export function attachmentScenePointable(note: AttachmentSceneSentNote) {
  const { message, id } = SENT_NOTE_AT[note]
  const opening = sentNoteChatOpening(message, id, [
    ATTACHMENT_SCENE_SENT,
    ATTACHMENT_SCENE_REPLY,
    ATTACHMENT_SCENE_SENT_WEBSITE,
  ])
  return opening?.kind === 'file' && chatFilePointable(opening.file)
}

/** The agent's Mark call on the PDF, as its tool row reads it (decision 57d987fd). */
export const ATTACHMENT_SCENE_AGENT_MARK = {
  toolName: 'appNoteMark',
  args: {
    comment: '$144 here: twelve months, not ten',
    area: { page: 3, x: 66, y: 120, width: 220, height: 24 },
    options: { file: ATTACHMENT_SCENE_PATHS.pdf },
  },
  result: {
    note: ATTACHMENT_SCENE_REPLY.appNotes![0]!,
    listed: {
      noteId: 'a',
      number: 1,
      messageIndex: 1,
      author: 'agent',
      kind: 'Mark',
      label: 'Page 3, area',
      where: 'pricing-spec.pdf · Page 3, area',
      file: ATTACHMENT_SCENE_PATHS.pdf,
    },
  },
}

/** The place of the app the agent has open beside the chat, as its waiting tool row names it. */
export const ATTACHMENT_SCENE_APP_PLACE = 'localhost:5173/projects/thefactory-knowledge/app'

/**
 * The agent's Open the page calls, as their tool rows read them: one naming nothing (the page
 * open beside the chat, said by its place while it runs), one whose page went to a website (its
 * address read from the result), one on an attached HTML file (the file's name from the result).
 */
export const ATTACHMENT_SCENE_OPEN_PAGE = {
  running: { id: 'open-now', args: {} },
  website: {
    id: 'open-site',
    args: { projectId: 'acme' },
    result: {
      sessionId: 's2',
      holder: 'agent',
      url: 'https://acme.dev/signup?plan=team',
      title: 'Sign up',
      kind: 'website',
      snapshot: '- button "Create account" [ref=e3]',
    } satisfies AppNotePage,
  },
  file: {
    id: 'open-file',
    args: { sessionId: 's3' },
    result: {
      sessionId: 's3',
      holder: 'agent',
      url: 'https://overseer.local/chat-attachments/media#appnote-file=welcome-v2.html',
      title: 'Welcome v2',
      kind: 'attachment',
      file: ATTACHMENT_SCENE_PATHS.html,
      runScripts: true,
      snapshot: '- button "Start free trial" [ref=e2]',
    } satisfies AppNotePage,
  },
} as const

/** The address an attached HTML file went to after a link was followed. */
export const ATTACHMENT_SCENE_LEFT_URL = 'https://acme.dev/signup'

/** The signed address the HTML file's frame is loaded from. */
export const ATTACHMENT_SCENE_SERVED_URL =
  'http://localhost:7001/api/v1/chat-attachments/media?file=welcome-v2.html&sig=fixed'

/**
 * The HTML frame in each state: on the file, after it followed a link to acme.dev/signup, or after
 * it loaded a page with no bridge, which reports no address.
 */
export function attachmentSceneFrame(state: AttachmentSceneHtmlState) {
  const location = (url: string) => ({
    type: 'message' as const,
    data: { type: ATTACHED_HTML_LOCATION_TYPE, payload: { url } },
  })
  const onFile = nextAttachedHtmlFrame(
    attachedHtmlFrameStart(ATTACHMENT_SCENE_SERVED_URL),
    location(ATTACHMENT_SCENE_SERVED_URL),
  )
  if (state === 'left') return nextAttachedHtmlFrame(onFile, location(ATTACHMENT_SCENE_LEFT_URL))
  if (state !== 'left-unknown') return onFile
  const loaded = nextAttachedHtmlFrame(onFile, { type: 'load' })
  return nextAttachedHtmlFrame(loaded, { type: 'load' })
}

/** What pointing at the HTML file points at in each state: the file, or the page it went to. */
export function attachmentSceneHtmlPlace(state: AttachmentSceneHtmlState) {
  const html = ATTACHMENT_SCENE_FILES.html
  return attachmentPointingPlace(
    html,
    attachedHtmlNoteSource(attachmentSceneFrame(state), attachmentNoteSource(html)),
  )
}

/** A file whose name is longer than any tile, callout or bar has room for. */
export const ATTACHMENT_SCENE_LONG_PATH = `${DIR}/0a1b50-quarterly-pricing-review-annual-and-monthly-plans-for-every-region-final-v3.pdf`

const LONG_FILE = attachmentFileOf(ATTACHMENT_SCENE_LONG_PATH)!

/** The long name as the tile, its callout and the pointing bar give it: they truncate it. */
export function attachmentSceneLongName() {
  const tile = attachmentTileOf(ATTACHMENT_SCENE_LONG_PATH, { pointing: true, removable: true })
  return {
    tile,
    bar: {
      title: attachmentPointingPlace(LONG_FILE, attachmentNoteSource(LONG_FILE)).title,
      where: attachmentWhere(LONG_FILE, { page: { at: 1, of: 4 } }),
    },
  }
}

const MANY_KINDS = ['video', 'image', 'pdf'] as const

/**
 * Nine notes made in turn on a video, a picture and a PDF: each file's group reads 1, 4, 7 /
 * 2, 5, 8 / 3, 6, 9 (a note never renumbers), and the video's panel lists three of nine.
 */
export const ATTACHMENT_SCENE_MANY: AppNote[] = Array.from({ length: 9 }, (_, index) => {
  const kind = MANY_KINDS[index % MANY_KINDS.length]!
  const round = Math.floor(index / MANY_KINDS.length)
  const target: AppNoteTarget =
    kind === 'video'
      ? { kind: 'moment', timeSec: 3 + round * 5 }
      : kind === 'pdf'
        ? { kind: 'area', page: round + 1, rect: box(66, 120, 220, 24, 'page-pt') }
        : { kind: 'area', rect: box(300, 250 + round * 150, 680, 72, 'media-px') }
  return at(kind, `many-${index + 1}`, `Note ${index + 1} on the ${kind}`, target)
})

/**
 * Three notes on the video at the same second (0:13), two of them the person's and one the
 * agent's: they share one flag, `1 +2`, read “3 notes at 0:13”, and each press shows the next.
 */
export const ATTACHMENT_SCENE_SAME_SECOND: AppNote[] = [
  at('video', 'same-1', 'Spinner starts here', {
    kind: 'moment',
    timeSec: 13,
    rect: box(250, 150, 220, 105, 'media-px'),
  }),
  at('video', 'same-2', 'The button greys out a beat later', { kind: 'moment', timeSec: 13.4 }),
  at('video', 'same-3', 'POST /signup is sent here', { kind: 'moment', timeSec: 13.8 }, true),
]

/** The panel of a file with no notes yet, and the one for many notes across files. */
export function attachmentSceneEdgePanel(edge: 'empty' | 'many', phone: boolean) {
  const notes =
    edge === 'empty'
      ? attachmentFileNotes([], [], ATTACHMENT_SCENE_FILES.csv.file)
      : attachmentFileNotes(ATTACHMENT_SCENE_MANY, [], ATTACHMENT_SCENE_FILES.video.file)
  const state: NotesPanelState = { ...NOTES_PANEL_START, shown: 'revealed' }
  return notesPanelView(state, {
    mine: notes.mine,
    agent: notes.agent,
    elsewhere: notes.elsewhere,
    phone,
  })
}

/** What the agent does on each file in the agent-points scenes: marks page 3, captures 0:09, picks a button. */
export const ATTACHMENT_SCENE_AGENT_ACTIVITY: Record<
  'pdf' | 'video' | 'html',
  RemoteBrowserAgentActivity
> = {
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
    rect: { x: 0, y: 0, width: 720, height: 120, timeSec: 9 },
  },
  html: {
    file: ATTACHMENT_SCENE_PATHS.html,
    action: 'picking',
    phase: 'start',
    label: '“Talk to sales” button',
  },
}

/** A socket that tells, just after the viewer listens, that the agent is at work on a file. */
export function attachmentSceneAgentSocket(activity: RemoteBrowserAgentActivity): AppNoteSocket {
  return {
    on: <T>(event: string, handler: (data: T) => void) => {
      if (event !== REMOTE_BROWSER_EVENT.agentActivity) return () => {}
      const timer = setTimeout(
        () =>
          handler({
            scope: 'group:thefactory',
            chatKey: getChatContextKey(ATTACHMENT_SCENE_CONTEXT),
            activity,
          } as T),
        ATTACHMENT_SCENE_AGENT_DELAY_MS,
      )
      return () => clearTimeout(timer)
    },
  }
}

/** Each sign-off file's filed item: its kind and where its preview comes from (a picture by its drawing). */
export const ATTACHMENT_SCENE_SIGN_OFF_EVIDENCE: Record<
  string,
  {
    kind: ReviewEvidenceKind
    mediaType: string
    url: string
    media?: 'image' | 'video'
    /** A paged document's first page as the backend draws it for `page=1`. */
    pageUrl?: string
  }
> = {
  'checkout-error.png': {
    kind: 'screenshot',
    mediaType: 'image/png',
    url: ATTACHMENT_SCENE_IMAGE_URL,
    media: 'image',
  },
  'pricing-spec.pdf': {
    kind: 'report',
    mediaType: 'application/pdf',
    url: ATTACHMENT_SCENE_PDF_URL,
    pageUrl: ATTACHMENT_SCENE_PDF_PAGE_URL,
  },
  'signup-run.mp4': {
    kind: 'recording',
    mediaType: 'video/mp4',
    url: CHECKOUT_VIDEO_URL,
    media: 'video',
  },
  'pricing-notes.md': {
    kind: 'report',
    mediaType: 'text/markdown',
    url: `data:text/plain;charset=utf-8,${encodeURIComponent(ATTACHMENT_SCENE_MARKDOWN)}`,
  },
}

export const ATTACHMENT_SCENE_SIGN_OFF_PREFIX = 'ev-'

export const ATTACHMENT_SCENE_EXPIRES_AT = '2999-01-01T00:00:00.000Z'

const signOffFile = (name: string): TicketUpdateCardFile =>
  ticketUpdateCardFile({
    name,
    mediaType: ATTACHMENT_SCENE_SIGN_OFF_EVIDENCE[name]!.mediaType,
    projectId: 'scene',
    evidenceId: `${ATTACHMENT_SCENE_SIGN_OFF_PREFIX}${name}`,
    downloadPath: `/projects/scene/review-evidence/${ATTACHMENT_SCENE_SIGN_OFF_PREFIX}${name}/content`,
  })

/** A sign-off post's files: the standard tile with pointing off, one the words do not cite, and one filed to attach. */
export const ATTACHMENT_SCENE_SIGN_OFF = {
  attached: {
    label: SIGN_OFF_ATTACHMENTS_TEXT.attached,
    files: [
      signOffFile('checkout-error.png'),
      signOffFile('pricing-spec.pdf'),
      signOffFile('signup-run.mp4'),
    ],
  },
  uncited: new Set([`${ATTACHMENT_SCENE_SIGN_OFF_PREFIX}signup-run.mp4`]),
  filed: [signOffFile('pricing-notes.md')],
}

/** The agent's two Marks waiting for the person's OK: one on a file, one on the app. */
export const ATTACHMENT_SCENE_WAITING = {
  file: {
    area: { page: 3, x: 66, y: 120, width: 220, height: 24 },
    options: { file: ATTACHMENT_SCENE_PATHS.pdf },
  },
  app: { area: { ref: 'e88' }, comment: 'Long project names are cut off' },
}

/** An ask for the agent's Mark, decided on its row. */
export const attachmentSceneWaitingAsk = (
  id: string,
  args: Record<string, unknown>,
): PendingToolGrant => ({
  id,
  chatRunner: 'api',
  label: 'Mark an area',
  toolName: 'appNoteMark',
  inline: true,
  args,
  decide: async () => {},
})

/**
 * The chat's video as its digest and media read it in the scenes: ready, with the poster its
 * digest made (`poster`, the picture served for it). Nothing is read from the network.
 */
export function attachmentSceneVideoChat(
  poster: string = ATTACHMENT_SCENE_VIDEO_POSTER_URL,
): ChatVideoAttachments {
  const video = ATTACHMENT_SCENE_PATHS.video
  return {
    context: ATTACHMENT_SCENE_CONTEXT,
    fixedDigests: {
      [video]: {
        stage: 'ready',
        poster: '.factory/video-digests/0a1b31/stills/t-00m00.0s.jpg',
        durationSec: 16,
        width: 1280,
        height: 720,
      },
    },
    fixedMedia: { [video]: { video: ATTACHMENT_SCENE_MEDIA.video.url, still: poster } },
  }
}
