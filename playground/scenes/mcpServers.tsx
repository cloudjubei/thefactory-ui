import { useState, type ReactNode } from 'react'
import {
  MCP_SERVERS_LAYOUT_LABELS,
  MCP_SERVERS_LAYOUTS,
  mcpServersIntro,
  mcpServerViews,
  SIGN_IN_SESSION_TEXT,
  type McpServerDraft,
  type McpServerOwner,
  type McpServerRow,
  type McpServerSignIns,
  type McpServersLayout,
  type McpServerStanding,
  type McpServerTestResult,
} from 'thefactory-ui/headless'
import { McpServerSettingsPanel, SegmentedControl } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  MCP_CLIENT_STATES,
  mcpClientPanelData,
  type McpClientStateId,
} from './mcpServerClientFixtures'

const noop = () => {}
const refused = async () => undefined
const kept = async () => true

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

const PROJECT: McpServerOwner = { kind: 'project', projectId: 'orb-web' }
const GROUP: McpServerOwner = { kind: 'group', groupId: 'orb' }

const ZEPHI: McpServerRow = {
  id: 'zephi',
  name: 'Zephi',
  url: 'https://mcp.zephi.example.com/mcp',
  authType: 'oauth',
  hasCredential: true,
  onlyReads: false,
  source: 'group',
  groupId: 'orb',
}
const LINEAR: McpServerRow = {
  id: 'linear',
  name: 'Linear',
  url: 'https://mcp.linear.app/mcp',
  authType: 'oauth',
  hasCredential: false,
  onlyReads: false,
  source: 'project',
}
const SENTRY: McpServerRow = {
  id: 'sentry',
  name: 'Sentry',
  url: 'https://mcp.sentry.dev/mcp',
  authType: 'bearer',
  hasCredential: true,
  onlyReads: false,
  source: 'project',
}
const DOCS: McpServerRow = {
  id: 'docs',
  name: 'Docs search',
  url: 'http://localhost:3845/mcp',
  authType: 'none',
  hasCredential: false,
  onlyReads: false,
  source: 'project',
}

const tool = (toolName: string, readOnly: boolean, description: string) => ({
  name: `zephi_${toolName}`,
  toolName,
  readOnly,
  description,
})

const ZEPHI_STANDING: McpServerStanding = {
  serverId: 'zephi',
  status: 'connected',
  toolCount: 6,
  omittedTools: 0,
  tools: [
    tool('getStatus', true, 'How the environment stands right now.'),
    tool('getUser', true, 'One user by id.'),
    tool('listGoals', true, 'Every goal of a user.'),
    tool('queryTable', true, 'Read rows from a table, with filters.'),
    tool('resendCheckin', false, 'Send a user their check-in again.'),
    tool('pauseUser', false, 'Pause a user’s messages.'),
  ],
}
const LINEAR_STANDING: McpServerStanding = {
  serverId: 'linear',
  status: 'needs-sign-in',
  toolCount: 0,
  omittedTools: 0,
  tools: [],
}
const SENTRY_STANDING: McpServerStanding = {
  serverId: 'sentry',
  status: 'connected',
  toolCount: 2,
  omittedTools: 3,
  tools: [
    {
      name: 'sentry_listIssues',
      toolName: 'listIssues',
      readOnly: true,
      description: 'Open issues in a project.',
    },
    {
      name: 'sentry_resolveIssue',
      toolName: 'resolveIssue',
      readOnly: false,
      description: 'Mark an issue resolved.',
    },
  ],
}
const DOCS_STANDING: McpServerStanding = {
  serverId: 'docs',
  status: 'unreachable',
  reason: 'Connection refused at localhost:3845',
  toolCount: 0,
  omittedTools: 0,
  tools: [],
}

const PROJECT_ROWS = [ZEPHI, LINEAR, SENTRY, DOCS]
const GROUP_ROWS = [ZEPHI]
const STANDINGS = [ZEPHI_STANDING, LINEAR_STANDING, SENTRY_STANDING, DOCS_STANDING]
const GROUP_TITLES = { orb: 'ORB' }

type PanelOptions = {
  owner?: McpServerOwner
  rows?: McpServerRow[]
  standings?: McpServerStanding[]
  checking?: boolean
  statusFailed?: boolean
  tests?: Record<string, McpServerTestResult>
  testing?: string[]
  signIns?: McpServerSignIns
  error?: string
  busy?: boolean
  loading?: boolean
  layout?: McpServersLayout
  openId?: string
  draft?: McpServerDraft
  removingId?: string
  onSetOnlyReads?: (serverId: string, onlyReads: boolean) => void
}

function panel({
  owner = PROJECT,
  rows = PROJECT_ROWS,
  standings = STANDINGS,
  checking = false,
  statusFailed,
  tests,
  testing,
  signIns,
  error,
  busy = false,
  loading = false,
  layout,
  openId,
  draft,
  removingId,
  onSetOnlyReads,
}: PanelOptions = {}) {
  const views = mcpServerViews({
    owner,
    rows,
    standings: checking ? undefined : standings,
    groupTitles: GROUP_TITLES,
    ...(statusFailed ? { statusFailed } : {}),
    ...(tests ? { tests } : {}),
    ...(testing ? { testing } : {}),
    ...(signIns ? { signIns } : {}),
  })
  return (
    <McpServerSettingsPanel
      views={loading ? undefined : views}
      ownRows={rows.filter((row) => owner.kind === 'group' || row.source === 'project')}
      intro={mcpServersIntro(owner, owner.kind === 'group' ? 'ORB' : 'ORB web', 'MAIN')}
      error={error ?? null}
      busy={busy}
      onAdd={refused}
      onRemove={kept}
      onSetToken={kept}
      onSignIn={noop}
      onTest={noop}
      onSetOnlyReads={onSetOnlyReads ?? noop}
      onSetClient={kept}
      onClearClient={kept}
      {...(layout ? { layout } : {})}
      {...(openId ? { initialOpenId: openId } : {})}
      {...(draft ? { initialDraft: draft } : {})}
      {...(removingId ? { initialRemovingId: removingId } : {})}
    />
  )
}

/** The three layouts, switched on the board itself. */
function ChooseLayout({ initial = 'rows' }: { initial?: McpServersLayout }) {
  const [layout, setLayout] = useState<McpServersLayout>(initial)
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        ariaLabel="Layout"
        value={layout}
        onChange={(next) => setLayout(next as McpServersLayout)}
        options={MCP_SERVERS_LAYOUTS.map((value) => ({
          value,
          label: MCP_SERVERS_LAYOUT_LABELS[value],
        }))}
      />
      {panel({ layout, openId: layout === 'rows' ? undefined : 'zephi' })}
    </div>
  )
}

/** Zephi's tools as the backend counts them with the switch on: the one it marks destructive still asks. */
const ZEPHI_DESTRUCTIVE = new Set(['pauseUser'])
const zephiStanding = (onlyReads: boolean): McpServerStanding => ({
  ...ZEPHI_STANDING,
  tools: ZEPHI_STANDING.tools.map((t) => ({
    ...t,
    readOnly: onlyReads ? !ZEPHI_DESTRUCTIVE.has(t.toolName) : t.readOnly,
  })),
})

/** "This server only reads", switched on the board itself. */
function OnlyReads({ initial = true }: { initial?: boolean }) {
  const [onlyReads, setOnlyReads] = useState(initial)
  return panel({
    owner: GROUP,
    rows: [{ ...ZEPHI, onlyReads }],
    standings: [zephiStanding(onlyReads)],
    openId: 'zephi',
    onSetOnlyReads: (_id, on) => setOnlyReads(on),
  })
}

/** One client state on the same section, from the fixtures the phone shows too. */
function clientPanel(id: McpClientStateId) {
  const state = MCP_CLIENT_STATES[id]
  const data = mcpClientPanelData(state)
  return (
    <McpServerSettingsPanel
      {...data}
      error={'error' in state ? state.error : null}
      busy={false}
      onAdd={refused}
      onRemove={kept}
      onSetToken={kept}
      onSignIn={noop}
      onTest={noop}
      onSetOnlyReads={noop}
      onSetClient={kept}
      onClearClient={kept}
      {...('openId' in state ? { initialOpenId: state.openId } : {})}
      {...('draft' in state ? { initialDraft: state.draft } : {})}
      {...('clientDraft' in state ? { initialClientDraft: state.clientDraft } : {})}
      {...('editingClient' in state ? { initialEditingClient: state.editingClient } : {})}
      {...('forgettingClient' in state ? { initialForgettingClient: state.forgettingClient } : {})}
    />
  )
}

const CLIENT_STATE_TEXT: Record<McpClientStateId, [string, string]> = {
  'client-add': [
    'Add: with a client you registered',
    'In a browser only: “Use a client you registered” unfolds the client ID, its secret and the return address registered with it. Added, then the client is set on the new server.',
  ],
  'client-add-bad-return': [
    'Add: a return address that is not a web address',
    'Said on its field before anything is sent; Add waits.',
  ],
  'client-none': [
    'No client yet',
    'The server registers a client itself at sign-in; “Use a client you registered” is folded away for one that lets none register.',
  ],
  'client-form': ['Setting a client', 'Client ID, an optional secret and return address.'],
  'client-set': [
    'Signs in with a client you registered',
    '“Client: <id> · secret set”: the secret is never shown. Change or Forget beside it.',
  ],
  'client-change': [
    'Changing the client',
    'The stored id and return address filled in; the secret blank keeps the one stored while the id stays.',
  ],
  'client-saving': [
    'A client on its way',
    'Shown at once, faded until the backend keeps it; rolled back with its reason if refused.',
  ],
  'client-refused': [
    'A client the backend refused',
    'Rolled back to what was there, with the backend’s reason above.',
  ],
  'client-forget': [
    'Forget the client, confirmed first',
    'Its sign-in goes with it, so the server needs signing in again.',
  ],
  'client-sign-in-failed': [
    'The server turned the sign-in down',
    'The server’s reason in the row’s error line, with Sign in again.',
  ],
}

const clientStates: SceneState[] = (Object.keys(MCP_CLIENT_STATES) as McpClientStateId[]).map(
  (id) => ({
    id,
    title: CLIENT_STATE_TEXT[id][0],
    description: CLIENT_STATE_TEXT[id][1],
    overlay: true,
    render: () => clientPanel(id),
  }),
)

const LAYOUT_DESCRIPTIONS: Record<McpServersLayout, string> = {
  rows: 'The default that ships. One short row per server, the same as Agent types below it: a click opens the server in a window, so a long tool list never pushes the rest of Settings away.',
  folds:
    'A row unfolds in place, one at a time. Nothing covers the page, but an open server pushes Agent types down.',
  cards: 'Every server open at once: all actions in sight with no click, and the longest page.',
}

const layoutStates: SceneState[] = MCP_SERVERS_LAYOUTS.flatMap((layout) => [
  {
    id: `layout-${layout}`,
    title: MCP_SERVERS_LAYOUT_LABELS[layout],
    description: LAYOUT_DESCRIPTIONS[layout],
    render: () => page(panel({ layout, ...(layout === 'folds' ? { openId: 'zephi' } : {}) })),
  },
  {
    id: `layout-${layout}-phone`,
    title: `${MCP_SERVERS_LAYOUT_LABELS[layout]}, on a phone`,
    description: 'The small-screen width: the mobile app’s native section follows this.',
    render: () => phone(panel({ layout, ...(layout === 'folds' ? { openId: 'zephi' } : {}) })),
  },
])

const opened = (id: string, title: string, description: string, options: PanelOptions = {}) => ({
  id,
  title,
  description,
  overlay: true,
  render: () => panel(options),
})

export const MCP_SERVER_SCENES: Scene[] = [
  {
    id: 'mcp-servers',
    title: 'MCP servers in Settings',
    component: 'McpServerSettingsPanel',
    group: 'Settings',
    description:
      'A project’s or a group’s outside MCP servers, in Settings → Project and → Group on all three apps: add one by URL, sign in or set its token, see how it stands and the tools it offers with those that ask, test it, remove it. A project lists the servers it gets from its main group read-only, with where to change them. Three layouts to pick from; rows ship.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three layouts on one board, with the switch above them.',
        render: () => page(<ChooseLayout />),
      },
      ...layoutStates,
      {
        id: 'group',
        title: 'On a group',
        description: 'A main group’s own server: nothing here is read-only.',
        render: () => page(panel({ owner: GROUP, rows: GROUP_ROWS })),
      },
      {
        id: 'none-yet',
        title: 'No servers yet',
        render: () => page(panel({ rows: [] })),
      },
      {
        id: 'loading',
        title: 'Loading',
        render: () => page(panel({ loading: true })),
      },
      {
        id: 'checking',
        title: 'Status not in yet',
        description: 'The list comes first; the status can take five seconds.',
        render: () => page(panel({ checking: true })),
      },
      {
        id: 'status-failed',
        title: 'Status could not be read',
        render: () => page(panel({ standings: [], statusFailed: true })),
      },
      {
        id: 'read-failed',
        title: 'The list could not be read',
        render: () =>
          page(
            panel({
              rows: [],
              error: 'The backend is temporarily unavailable. Try again in a moment.',
            }),
          ),
      },
      opened(
        'open-connected',
        'A connected server',
        'Its tools, those that ask first; Sign in again stays quiet because it is not needed.',
        { openId: 'zephi', owner: GROUP, rows: GROUP_ROWS },
      ),
      opened('open-needs-sign-in', 'Needs sign-in', 'Sign in is the one thing to do here.', {
        openId: 'linear',
      }),
      opened(
        'open-sign-in-starting',
        'Opening the sign-in',
        'Shown at once on the press, while the backend opens the server’s page; it then shows inside the app, and the section reads again once it finished.',
        { openId: 'linear', signIns: { linear: { step: 'starting' } } },
      ),
      opened(
        'open-sign-in-timed-out',
        'A sign-in that ran out',
        'Nobody finished it for 15 minutes: it closed by itself, and the section says so.',
        { openId: 'linear', error: SIGN_IN_SESSION_TEXT.timedOut },
      ),
      opened(
        'open-sign-in-refused',
        'A sign-in that cannot start',
        'The 422’s reason, above the details.',
        { openId: 'linear', error: 'The server publishes no sign-in details.' },
      ),
      opened(
        'open-token',
        'A token server',
        'A token is saved, never shown back. Blank keeps it. Tools were left out, and it says so.',
        { openId: 'sentry' },
      ),
      opened('open-needs-token', 'Needs a token', 'No token yet.', {
        openId: 'sentry',
        rows: [{ ...SENTRY, hasCredential: false }],
        standings: [{ ...LINEAR_STANDING, serverId: 'sentry' }],
      }),
      opened('open-unreachable', 'Can’t reach it', 'The reason, in the server’s words.', {
        openId: 'docs',
      }),
      opened(
        'open-no-sign-in-wanted',
        'Added with no sign-in, but it wants one',
        'Nothing here can fix it, so it says what to do.',
        {
          openId: 'docs',
          standings: [{ ...LINEAR_STANDING, serverId: 'docs' }],
        },
      ),
      {
        id: 'open-only-reads',
        title: 'This server only reads',
        description:
          'The person says the server only reads: its tools run without asking and runs get them. Off by default. A tool the server itself marks destructive still asks. Flip the switch to compare.',
        overlay: true,
        render: () => <OnlyReads />,
      },
      opened(
        'open-from-group',
        'On a project, from its group',
        'Test works; there is no sign-in or Remove, and it says where to change it.',
        { openId: 'zephi' },
      ),
      opened('open-testing', 'Testing', 'Test waits up to five seconds.', {
        openId: 'zephi',
        owner: GROUP,
        rows: GROUP_ROWS,
        testing: ['zephi'],
      }),
      opened(
        'open-tested',
        'Tested',
        'The answer takes over from the recent status, chip included.',
        {
          openId: 'zephi',
          owner: GROUP,
          rows: GROUP_ROWS,
          tests: {
            zephi: { status: 'unreachable', reason: 'The server did not answer', tools: [] },
          },
        },
      ),
      opened('add', 'Add a server', 'Name, URL and how it signs in.', {
        draft: { name: '', url: '', authType: 'oauth' },
      }),
      opened('add-plain-http', 'Add: a URL the backend would refuse', 'Said before it is sent.', {
        draft: { name: 'Zephi', url: 'http://mcp.zephi.example.com/mcp', authType: 'bearer' },
      }),
      opened('add-refused', 'Add: refused by the backend', 'What went wrong, in the form.', {
        draft: { name: 'Zephi', url: 'https://mcp.zephi.example.com/mcp', authType: 'none' },
        error: 'Could not add the server.',
      }),
      opened('remove', 'Remove, confirmed first', 'It stays until this is confirmed.', {
        removingId: 'linear',
      }),
      ...clientStates,
    ],
    controls: [
      {
        id: 'layout',
        label: 'Layout',
        kind: 'choice',
        options: MCP_SERVERS_LAYOUTS.map((id) => ({ id, label: MCP_SERVERS_LAYOUT_LABELS[id] })),
        default: 'rows',
      },
      {
        id: 'owner',
        label: 'Whose Settings',
        kind: 'choice',
        options: [
          { id: 'project', label: 'A project' },
          { id: 'group', label: 'A group' },
        ],
        default: 'project',
      },
    ],
    presets: MCP_SERVERS_LAYOUTS.map((id) => ({
      id,
      name: MCP_SERVERS_LAYOUT_LABELS[id],
      values: { layout: id },
    })),
    play: (values) => {
      const layout = (values.layout ?? 'rows') as McpServersLayout
      return page(
        panel({
          layout,
          ...(values.owner === 'group' ? { owner: GROUP, rows: GROUP_ROWS } : {}),
          ...(layout === 'folds' ? { openId: 'zephi' } : {}),
        }),
      )
    },
  },
]
