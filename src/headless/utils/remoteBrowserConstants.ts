import type {
  RemoteBrowserMode,
  RemoteBrowserRecording,
  RemoteBrowserState,
} from './remoteBrowserTypes'

export const REMOTE_BROWSER_EVENT = {
  frame: 'remoteBrowser:frame',
  ended: 'remoteBrowser:ended',
  refused: 'remoteBrowser:watch-refused',
  changed: 'remoteBrowser:sessions-changed',
  agentActivity: 'remoteBrowser:agent-activity',
  recording: 'remoteBrowser:recording',
  localRefused: 'remoteBrowser:refused',
} as const

/** The code a refusal of a local address no one allowed carries. */
export const REMOTE_BROWSER_LOCAL_ADDRESS_CODE = 'localAddress'

/** The longest a recording runs unless the backend says otherwise: 10 minutes. */
export const REMOTE_BROWSER_RECORDING_MAX_SEC = 600

/** The timer chip turns amber and counts down this long before the cap. */
export const REMOTE_BROWSER_RECORDING_WARN_LEFT_MS = 60_000

/** How often the timer chip's clock moves. */
export const REMOTE_BROWSER_RECORDING_TICK_MS = 250

/** A recording that ran within this of its cap stopped by itself at it. */
export const REMOTE_BROWSER_RECORDING_CAP_SLACK_SEC = 1

export const REMOTE_BROWSER_RECORDING_IDLE: RemoteBrowserRecording = {
  phase: 'idle',
  sessionId: null,
  startedAtMs: null,
  maxSec: REMOTE_BROWSER_RECORDING_MAX_SEC,
  capped: false,
}

export const REMOTE_BROWSER_MESSAGE = {
  watch: 'remoteBrowser:watch',
  unwatch: 'remoteBrowser:unwatch',
} as const

/** A drag shorter than this, either way, is a press, not an area. */
export const REMOTE_BROWSER_MIN_MARK_PX = 6

/** A pick's box until the browser says what it found: a ring around the point pressed. */
export const REMOTE_BROWSER_PICK_RING_PX = 16

/** Moves go no more often than this; the page sees hover without a request per pixel. */
export const REMOTE_BROWSER_MOVE_EVERY_MS = 80

/** The view's size settles this long before the browser is resized to it. */
export const REMOTE_BROWSER_RESIZE_AFTER_MS = 250

/** What the agent did stays shown this long after it is done, so a quick step can still be seen. */
export const REMOTE_BROWSER_AGENT_CLEAR_MS = 1200

/** The agent's pointer takes this long to move to what it acts on. */
export const REMOTE_BROWSER_AGENT_MOVE_MS = 450

/** The outline of an area the agent marks takes this long to draw itself. */
export const REMOTE_BROWSER_AGENT_DRAW_MS = 450

/** Keys sent by name; any other single character is typed as text. */
export const REMOTE_BROWSER_NAMED_KEYS: readonly string[] = [
  'Enter',
  'Tab',
  'Backspace',
  'Delete',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]

export const REMOTE_BROWSER_MODES: readonly { value: RemoteBrowserMode; label: string }[] = [
  { value: 'browse', label: 'Browse' },
  { value: 'pick', label: 'Pick' },
  { value: 'mark', label: 'Mark' },
]

export const REMOTE_BROWSER_TEXT = {
  open: 'Browser',
  openLabel: 'Open a browser beside the chat',
  address: 'Address',
  addressPlaceholder: 'Type a web address',
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  close: 'Close browser',
  modes: 'What a press does',
  page: 'Page',
  youDrive: 'You’re driving',
  agentDrives: 'Agent driving',
  agentPage: 'Agent’s page',
  takeOver: 'Take over',
  handBack: 'Hand back',
  agentCursor: 'Agent',
  pickTitle: (n: number) => `Pick ${n}`,
  markTitle: (n: number) => `Mark ${n}`,
  area: (width: number, height: number) => `Area ${width} × ${height}`,
  size: (width: number, height: number) => `${width} × ${height}`,
  noteLabel: 'Note for the agent (optional)',
  cancel: 'Cancel',
  add: 'Add to message',
  notes: 'Browser notes',
  emptyTitle: 'Open a page',
  emptyBody: 'Type an address above to see any website here, beside the chat.',
  reconnectingTitle: 'Reconnecting…',
  reconnectingBody:
    'The browser stopped answering. The page comes back where it was; your notes are kept.',
  tryNow: 'Try now',
  endedTitle: 'Browser closed',
  endedBody: 'This browser was closed. Your notes are kept.',
  openAgain: 'Open again',
  badAddress: 'Type an http or https address.',
  openFailed: 'The page didn’t open.',
  closeFailed: 'The browser didn’t close.',
  inputFailed: 'The page didn’t take that.',
  noteFailed: 'Nothing was picked there.',
  dismiss: 'Dismiss',
  typeOnPage: 'Type on the page',
  messages: (count: number) => `${count} message${count === 1 ? '' : 's'}`,
  record: 'Record',
  recordLabel: 'Record this page',
  recordStartFailed: 'Recording didn’t start.',
  recordStopFailed: 'Recording didn’t stop.',
  capped: (cap: string) => `Stopped at ${cap}, the longest a recording runs.`,
  localAddress: (host: string) => `${host} is a local address. Once allowed, it opens freely.`,
  allowLocalAddress: 'Allow this local address',
  allowFailed: 'That address wasn’t allowed.',
} as const

/** What the band of the agent's page says, and what the agent is doing on it. */
export const REMOTE_BROWSER_AGENT_TEXT = {
  usingPage: 'Agent is using a page',
  usingThisPage: 'Agent is using this page',
  watch: 'Watch',
  watchLabel: 'Watch the agent’s page beside the chat',
  hide: 'Hide',
  keepsWorking: 'The agent keeps working',
  hideLabel: 'Hide the page; the agent keeps working',
  pageOpen: 'The agent’s page is open',
  agentsPage: 'The agent’s page',
  hideIdleLabel: 'Hide the agent’s page',
  closeLabel: 'Close the agent’s page',
  pointer: 'Agent',
  reading: 'Reading the page',
  opening: (host: string) => `Opening ${host}`,
  openingPage: 'Opening a page',
  picking: (label: string) => `Picking ${label}`,
  pickingSomething: 'Picking on the page',
  marking: 'Marking an area',
  capturing: 'Taking a picture',
  scrolling: (direction: string) => `Scrolling ${direction}`,
  scrollingTo: (label: string) => `Scrolling to ${label}`,
  scrollingPage: 'Scrolling the page',
} as const

/** Directions a scroll's label may name, as the caption says them. */
export const REMOTE_BROWSER_SCROLL_DIRECTIONS: readonly string[] = ['up', 'down', 'left', 'right']

export const REMOTE_BROWSER_EMPTY_STATE: RemoteBrowserState = {
  sessions: [],
  shownId: null,
  address: '',
  title: '',
  status: 'idle',
  frame: null,
  mode: 'browse',
  takenOver: false,
  draft: null,
  notes: [],
  placed: [],
  history: [],
  historyAt: -1,
  error: null,
  agentActivity: null,
  recording: REMOTE_BROWSER_RECORDING_IDLE,
  localAddress: null,
}
