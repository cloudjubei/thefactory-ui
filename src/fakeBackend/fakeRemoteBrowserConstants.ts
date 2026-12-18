import { UI_BROWSER_RECORDING_DEFAULTS } from 'thefactory-tools/constants'

import type { FakeRemoteBrowserPlan } from './fakeRemoteBrowserTypes'

/** The page a person's browser opens on when the address it was given is not a web address. */
export const FAKE_BROWSER_PAGE_URL = 'https://acme.dev/pricing'

/** The page the agent of a story chat shares, already open. */
export const FAKE_BROWSER_SHARED_URL = 'https://acme.dev/pricing?plan=team'

export const FAKE_BROWSER_TITLE = 'Pricing - Acme'

export const FAKE_BROWSER_AGENT_RUN_ID = 'fixture-run'

export const FAKE_BROWSER_VIEWPORT = { width: 1024, height: 700 } as const

/** Narrower than this, the page stacks its plans. */
export const FAKE_BROWSER_NARROW_PX = 560

export const FAKE_BROWSER_SERIF = "Georgia, 'Times New Roman', serif"

export const FAKE_BROWSER_SANS = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"

export const FAKE_BROWSER_PLANS: readonly FakeRemoteBrowserPlan[] = [
  { name: 'Free', price: '$0', items: ['1 project', 'Community help'], go: 'Start', slug: 'free' },
  {
    name: 'Team',
    price: '$24',
    items: ['10 projects', 'Shared boards', 'Email help'],
    go: 'Start trial',
    slug: 'team',
  },
  {
    name: 'Business',
    price: '$79',
    items: ['Unlimited projects', 'SSO', 'Priority help'],
    go: 'Contact us',
    slug: 'business',
  },
]

/** The socket's events and messages for the browsers, as the backend names them. */
export const FAKE_BROWSER_EVENT = {
  frame: 'remoteBrowser:frame',
  ended: 'remoteBrowser:ended',
  watch: 'remoteBrowser:watch',
  unwatch: 'remoteBrowser:unwatch',
  agentActivity: 'remoteBrowser:agent-activity',
  recording: 'remoteBrowser:recording',
} as const

/** The longest a fake recording runs, as the recorder's own cap says. */
export const FAKE_BROWSER_RECORDING_MAX_SEC = UI_BROWSER_RECORDING_DEFAULTS.maxMs / 1000

/** The name a recording's clip is kept under among the chat's files, as the backend's. */
export const FAKE_BROWSER_RECORDING_FILE_NAME = 'browser-recording.webm'

/** The size a fake recording's clip reads as. */
export const FAKE_BROWSER_RECORDING_BYTES = 2_100_000

/** The `code` a refused local address answers with, as the backend's. */
export const FAKE_BROWSER_LOCAL_ADDRESS_CODE = 'localAddress'

/** Hosts on this computer or its network: loopback addresses, private ranges and `.local` names. */
export const FAKE_BROWSER_LOCAL_HOST_PATTERN =
  /^(127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|[^.]+\.local)$/

/** The agent of a shared page goes on to its next step this often while the page is watched. */
export const FAKE_BROWSER_AGENT_STEP_MS = 1600

/** Why the fake refuses, in the words the clients show. */
export const FAKE_BROWSER_REFUSED = {
  noContext: 'A chat context is required.',
  noSession: (sessionId: string) => `No browser ${sessionId} beside this chat.`,
  nothingThere: 'Nothing there.',
  recording: 'This page is already being recorded.',
  notRecording: 'This page is not being recorded.',
  localAddress: (host: string) =>
    `${host} is on this computer or its local network. Allow this local address to open it.`,
} as const
