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
} as const

/** The agent of a shared page goes on to its next step this often while the page is watched. */
export const FAKE_BROWSER_AGENT_STEP_MS = 1600

/** Why the fake refuses, in the words the clients show. */
export const FAKE_BROWSER_REFUSED = {
  noContext: 'A chat context is required.',
  noSession: (sessionId: string) => `No browser ${sessionId} beside this chat.`,
  nothingThere: 'Nothing there.',
} as const
