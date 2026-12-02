import { useState, type ReactNode } from 'react'
import {
  CliConfigsProvider,
  PROVIDER_CONNECTION_FORM_LAYOUT_LABELS,
  PROVIDER_CONNECTION_FORM_LAYOUTS,
  PROVIDER_OAUTH_COPY,
  type JiraCloudIdStatus,
  type ProviderConnectionDraft,
  type ProviderConnectionFormLayout,
  type ProviderConnectionMethod,
  type ProviderOAuthActions,
  type ProviderOAuthState,
  SIGN_IN_SESSION_TEXT,
} from 'thefactory-ui/headless'
import { ProviderConnectionsForm, SegmentedControl } from 'thefactory-ui/web'
// Not on the package's public surface: the chat renders it itself.
import CredentialCaptureCard from '../../src/web/compound/chat/CredentialCaptureCard'
import CredentialHelpPanel from '../../src/web/compound/chat/CredentialHelpPanel'
import {
  JIRA_SCOPED_TOKEN_HELP,
  JIRA_TOKEN_HELP,
} from '../../src/headless/utils/credentialCaptureHelpConstants'
import type { CredentialCapture } from '../../src/headless/utils/credentialCaptureTypes'
import type { Scene, SceneState } from '../showcase/types'
import { Dock } from './askRows'
import { OnFixtures } from './onFixtures'
import { useFakeProviderOAuth, WithSignInView } from './inAppSignInFixtures'
import { fakeSignInSession } from './inAppSignInSessions'

const page = (node: ReactNode) => <div className="w-[560px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

const noop = () => {}
const kept = async () => undefined
const never = () => new Promise<void>(noop)
const JIRA_SESSION = fakeSignInSession(
  'sign-in-jira',
  'provider-connection',
  'jira',
  'Sign in to Jira',
)
const OAUTH: ProviderOAuthActions = {
  setup: { github: true, jira: true },
  start: async () => ({ signInId: 'sign-in-1', session: JIRA_SESSION }),
  read: async () => ({ signInId: 'sign-in-1', status: 'waiting' }),
  show: noop,
  reserve: () => noop,
  onReport: () => noop,
  onEnded: () => noop,
  onReconnect: () => noop,
}
const OAUTH_NOT_SET_UP: ProviderOAuthActions = { ...OAUTH, setup: { github: false, jira: false } }
const STARTING: ProviderOAuthState = { step: 'starting', error: null }

type FormOptions = {
  draft?: Partial<ProviderConnectionDraft>
  method?: ProviderConnectionMethod
  layout?: ProviderConnectionFormLayout
  signIn?: ProviderOAuthState
  cloudIdStatus?: JiraCloudIdStatus
  oauth?: ProviderOAuthActions
}

const JIRA = { name: 'Acme Jira', provider: 'jira' }
const SITE = 'https://acme.atlassian.net'
const CLOUD_ID = '11111111-2222-4333-8444-555555555555'
const JIRA_FILLED = { ...JIRA, username: 'kamil@example.com', baseUrl: SITE }
const AZURE = { name: 'Acme boards', provider: 'azure-devops' }

function create({ draft, method, layout, signIn, cloudIdStatus, oauth }: FormOptions = {}) {
  return (
    <ProviderConnectionsForm
      mode={{ kind: 'create', onSubmit: kept }}
      onCancel={noop}
      oauth={oauth ?? OAUTH}
      {...(draft ? { initialDraft: draft } : {})}
      {...(method ? { initialMethod: method } : {})}
      {...(layout ? { layout } : {})}
      {...(signIn ? { initialSignIn: signIn } : {})}
      {...(cloudIdStatus ? { fixedCloudIdStatus: cloudIdStatus } : {})}
    />
  )
}

type EditOptions = {
  config?: Record<string, string>
  draft?: Partial<ProviderConnectionDraft>
  cloudIdStatus?: JiraCloudIdStatus
  oauth?: ProviderOAuthActions
  signIn?: ProviderOAuthState
}

function edit(
  tokenSource: 'oauth' | 'api-key',
  { config, draft, cloudIdStatus, oauth, signIn }: EditOptions = {},
) {
  return (
    <ProviderConnectionsForm
      mode={{
        kind: 'edit',
        onSubmit: kept,
        connection: {
          id: 'c1',
          name: 'Acme Jira',
          provider: 'jira',
          tokenSource,
          username: 'kamil@example.com',
          baseUrl: 'https://acme.atlassian.net',
          hasToken: true,
          hasRefreshToken: tokenSource === 'oauth',
          createdAt: '2026-11-01T00:00:00.000Z',
          updatedAt: '2026-11-01T00:00:00.000Z',
          ...(config ? { config } : {}),
        },
      }}
      onCancel={noop}
      oauth={oauth ?? OAUTH}
      {...(draft ? { initialDraft: draft } : {})}
      {...(signIn ? { initialSignIn: signIn } : {})}
      fixedCloudIdStatus={cloudIdStatus ?? 'idle'}
    />
  )
}

/** The three ways of offering sign-in on one board, with the switch above them. */
function ChooseLayout() {
  const [layout, setLayout] = useState<ProviderConnectionFormLayout>('choice')
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        ariaLabel="Layout"
        value={layout}
        onChange={(next) => setLayout(next as ProviderConnectionFormLayout)}
        options={PROVIDER_CONNECTION_FORM_LAYOUTS.map((value) => ({
          value,
          label: PROVIDER_CONNECTION_FORM_LAYOUT_LABELS[value],
        }))}
      />
      <div key={layout}>{create({ layout, draft: JIRA })}</div>
    </div>
  )
}

const LAYOUT_DESCRIPTIONS: Record<ProviderConnectionFormLayout, string> = {
  choice:
    'The default that ships. Two choices above the fields, opening on API token: a token always works, and sign-in shows only where the backend has it set up.',
  'button-first':
    'The Connect button above, then the token fields under “or”: everything in sight, and the longest form.',
  'link-below':
    'The token form as it was, with a quiet link to sign in instead: the shortest, and the easiest to miss.',
}

const layoutStates: SceneState[] = PROVIDER_CONNECTION_FORM_LAYOUTS.flatMap((layout) => [
  {
    id: `layout-${layout}`,
    title: PROVIDER_CONNECTION_FORM_LAYOUT_LABELS[layout],
    description: LAYOUT_DESCRIPTIONS[layout],
    render: () => page(create({ layout, draft: JIRA })),
  },
  {
    id: `layout-${layout}-phone`,
    title: `${PROVIDER_CONNECTION_FORM_LAYOUT_LABELS[layout]}, on a phone`,
    description: 'The small-screen width: the mobile app’s native form follows this.',
    render: () => phone(create({ layout, draft: JIRA })),
  },
])

const TICKET_CARD: CredentialCapture = {
  id: 'cap-ticket',
  purpose: 'Read and move the tickets for this story',
  provider: 'ticket-connection',
  preset: 'jira',
  status: 'requested',
  requestedAt: '2026-11-06T09:00:00.000Z',
}

const CARD_FILLED = {
  name: 'Acme Jira',
  username: 'kamil@example.com',
  baseUrl: SITE,
}

function Card({
  values,
  cloudIdStatus = 'idle',
}: {
  values?: Record<string, string>
  cloudIdStatus?: JiraCloudIdStatus
}) {
  return (
    <OnFixtures>
      <CliConfigsProvider>
        <Dock>
          <CredentialCaptureCard
            capture={TICKET_CARD}
            onSubmit={never}
            onCancel={never}
            fixedCloudIdStatus={cloudIdStatus}
            {...(values ? { initialValues: values } : {})}
          />
        </Dock>
      </CliConfigsProvider>
    </OnFixtures>
  )
}

function SignInFlowForm() {
  const [connected, setConnected] = useState(false)
  const oauth = useFakeProviderOAuth(OAUTH.setup, JIRA_SESSION)
  if (connected)
    return <p className="text-sm">Connected: the form closed and the list shows the connection.</p>
  return (
    <ProviderConnectionsForm
      mode={{ kind: 'create', onSubmit: kept }}
      onCancel={() => setConnected(true)}
      oauth={oauth}
      initialDraft={{ ...JIRA, cloudId: CLOUD_ID }}
      initialMethod="oauth"
    />
  )
}

function SignInFlow() {
  return page(
    <WithSignInView routes={{}}>
      <SignInFlowForm />
    </WithSignInView>,
  )
}

export const PROVIDER_CONNECTION_FORM_SCENES: Scene[] = [
  {
    id: 'provider-connection-form',
    title: 'Ticket connection form',
    component: 'ProviderConnectionsForm',
    group: 'Settings',
    description:
      'Adding a ticket connection in Settings → Tickets on all three apps: GitHub Issues, Jira or Azure DevOps with a token, and Connect with GitHub or Jira where the backend has sign-in set up. The provider’s own page shows inside the app and the form moves on by itself once it ends. A token is never shown back: blank on edit keeps it. Three ways of offering sign-in; two choices ship.',
    states: [
      {
        id: 'choose-layout',
        title: 'Pick a layout',
        description: 'The three ways of offering sign-in, with the switch above them.',
        render: () => page(<ChooseLayout />),
      },
      ...layoutStates,
      {
        id: 'jira-scoped',
        title: 'A token with scopes',
        description:
          'What a new Jira connection opens on: the kind of token that can post and move tickets. It says which scopes it needs.',
        render: () => page(create({ draft: JIRA, cloudIdStatus: 'idle' })),
      },
      {
        id: 'jira-scoped-finding',
        title: 'Finding the cloud id',
        description: 'Once the site URL is in, the backend asks the site. Nobody hunts for it.',
        render: () => page(create({ draft: JIRA_FILLED, cloudIdStatus: 'finding' })),
      },
      {
        id: 'jira-scoped-found',
        title: 'The cloud id found',
        render: () =>
          page(
            create({
              draft: { ...JIRA_FILLED, cloudId: CLOUD_ID, token: 'sample-token' },
              cloudIdStatus: 'found',
            }),
          ),
      },
      {
        id: 'jira-scoped-not-found',
        title: 'The site did not say',
        description: 'The field stays open to fill in by hand, and says where the id is.',
        render: () => page(create({ draft: JIRA_FILLED, cloudIdStatus: 'failed' })),
      },
      {
        id: 'jira-scoped-bad-id',
        title: 'A cloud id typed wrong',
        render: () =>
          page(create({ draft: { ...JIRA_FILLED, cloudId: 'acme' }, cloudIdStatus: 'idle' })),
      },
      {
        id: 'jira-scoped-bad-site',
        title: 'A site a token with scopes cannot reach',
        description: 'Scoped tokens route through Atlassian by cloud id, so only its sites work.',
        render: () =>
          page(
            create({
              draft: { ...JIRA_FILLED, baseUrl: 'https://jira.acme.com' },
              cloudIdStatus: 'idle',
            }),
          ),
      },
      {
        id: 'jira-classic',
        title: 'A classic token',
        description: 'No cloud id, and it says what a classic token cannot do.',
        render: () => page(create({ draft: { ...JIRA_FILLED, tokenType: 'classic' } })),
      },
      {
        id: 'jira-switch-to-scoped',
        title: 'Switching a connection to a token with scopes',
        description:
          'The same connection, so every project and group bound to it stays bound. A new token type needs a new token, so the field is no longer optional.',
        render: () =>
          page(
            edit('api-key', {
              draft: { tokenType: 'scoped', cloudId: CLOUD_ID },
              cloudIdStatus: 'found',
            }),
          ),
      },
      {
        id: 'jira-edit-scoped',
        title: 'Editing a token with scopes',
        description: 'Nothing of the token comes back: blank keeps it.',
        render: () =>
          page(edit('api-key', { config: { jiraApiTokenMode: 'scoped', cloudId: CLOUD_ID } })),
      },
      {
        id: 'azure-devops',
        title: 'Azure DevOps',
        description: 'An organization or project URL and a PAT. It has no sign-in.',
        render: () => page(create({ draft: AZURE })),
      },
      {
        id: 'azure-devops-filled',
        title: 'Azure DevOps, ready to add',
        render: () =>
          page(
            create({
              draft: {
                ...AZURE,
                baseUrl: 'https://dev.azure.com/acme/Platform',
                token: 'sample-token',
              },
            }),
          ),
      },
      {
        id: 'azure-devops-bad-url',
        title: 'A URL the connector would refuse',
        render: () =>
          page(create({ draft: { ...AZURE, baseUrl: 'http://dev.azure.com/acme/a/b' } })),
      },
      {
        id: 'sign-in-github',
        title: 'Connect with GitHub',
        description: 'Only a name is needed.',
        render: () =>
          page(create({ method: 'oauth', draft: { name: 'My GitHub', provider: 'github' } })),
      },
      {
        id: 'sign-in-jira',
        title: 'Connect with Jira',
        description: 'The backend needs the Jira cloud id to choose the site.',
        render: () => page(create({ method: 'oauth', draft: JIRA })),
      },
      {
        id: 'sign-in-not-set-up',
        title: 'Sign-in not set up on the backend',
        description:
          'The backend says so ahead of time, per provider, so the form offers the token alone. Nobody starts a sign-in that cannot finish.',
        render: () => page(create({ draft: JIRA, oauth: OAUTH_NOT_SET_UP })),
      },
      {
        id: 'sign-in-set-up-one-provider',
        title: 'Set up for one provider only',
        description: 'Jira offers sign-in, GitHub does not: the answer is per provider.',
        render: () =>
          page(
            create({
              draft: { name: 'My GitHub', provider: 'github' },
              oauth: { ...OAUTH, setup: { github: false, jira: true } },
            }),
          ),
      },
      {
        id: 'sign-in-cannot-start',
        title: 'The backend refused to start',
        description:
          'Set up, and still refused at the last moment: it shows on the form, and the token path stays.',
        render: () =>
          page(
            create({
              method: 'oauth',
              draft: JIRA,
              signIn: { step: 'ready', error: PROVIDER_OAUTH_COPY.notSetUp },
            }),
          ),
      },
      {
        id: 'sign-in-starting',
        title: 'Opening the sign-in',
        description:
          'Shown at once on the press, while the backend opens Jira’s page. Pressing again sends nothing more.',
        render: () => page(create({ method: 'oauth', draft: JIRA, signIn: STARTING })),
      },
      {
        id: 'sign-in-starting-phone',
        title: 'Opening the sign-in, on a phone',
        description: 'The small-screen width: the mobile app’s native view follows this.',
        render: () => phone(create({ method: 'oauth', draft: JIRA, signIn: STARTING })),
      },
      {
        id: 'sign-in-flow',
        title: 'Press, sign in inside the app, back on the form',
        description:
          'Press Connect with Jira: Jira’s own page shows inside the app, over the form (a made-up session here, so the page stays on opening). The showcase bar ends it as the backend would: signed in closes the form, ran out or failed says why on the form. Closing the sign-in goes back to the form silently.',
        render: () => <SignInFlow />,
      },
      {
        id: 'sign-in-timed-out',
        title: 'The sign-in ran out',
        description:
          'Nobody finished it for 15 minutes: it closed by itself, and the form says so.',
        render: () =>
          page(
            create({
              method: 'oauth',
              draft: JIRA,
              signIn: { step: 'ready', error: SIGN_IN_SESSION_TEXT.timedOut },
            }),
          ),
      },
      {
        id: 'sign-in-declined',
        title: 'Cancelled at the provider',
        description: 'The person said no on the provider’s page. Nothing changed.',
        render: () =>
          page(
            create({
              method: 'oauth',
              draft: JIRA,
              signIn: { step: 'ready', error: PROVIDER_OAUTH_COPY.declined },
            }),
          ),
      },
      {
        id: 'sign-in-failed',
        title: 'The sign-in did not finish',
        description:
          'The provider’s code could not be exchanged, or the Jira site was not reachable with this account. The form is told, and says so.',
        render: () =>
          page(
            create({
              method: 'oauth',
              draft: JIRA,
              signIn: { step: 'ready', error: PROVIDER_OAUTH_COPY.finishFailed },
            }),
          ),
      },
      {
        id: 'sign-in-lost',
        title: 'The backend restarted meanwhile',
        description:
          'Read on reconnecting: the backend no longer holds this sign-in, so waiting on would never end.',
        render: () =>
          page(
            create({
              method: 'oauth',
              draft: JIRA,
              signIn: { step: 'ready', error: PROVIDER_OAUTH_COPY.lost },
            }),
          ),
      },
      {
        id: 'edit-token',
        title: 'Editing a token connection',
        description: 'The stored token is not shown: blank keeps it.',
        render: () => page(edit('api-key')),
      },
      {
        id: 'edit-signed-in',
        title: 'Editing a signed-in connection',
        description:
          'Its name, and Reconnect: a new sign-in renews the token in place, so every project and group using it stays connected. Another provider or Jira site is refused.',
        render: () => page(edit('oauth')),
      },
      {
        id: 'edit-signed-in-phone',
        title: 'Editing a signed-in connection, on a phone',
        render: () => phone(edit('oauth')),
      },
      {
        id: 'reconnect-starting',
        title: 'Reconnecting',
        description: 'The same press as a first sign-in: Jira’s page shows inside the app.',
        render: () => page(edit('oauth', { signIn: STARTING })),
      },
      {
        id: 'reconnect-failed',
        title: 'A reconnect that did not finish',
        description: 'The connection keeps the token it had.',
        render: () =>
          page(
            edit('oauth', {
              signIn: { step: 'ready', error: PROVIDER_OAUTH_COPY.finishFailed },
            }),
          ),
      },
      {
        id: 'edit-signed-in-not-set-up',
        title: 'A signed-in connection, sign-in no longer set up',
        description: 'No Reconnect: it could not finish. Its name can still change.',
        render: () => page(edit('oauth', { oauth: OAUTH_NOT_SET_UP })),
      },
    ],
  },
  {
    id: 'ticket-connection-card',
    title: 'Connect a tracker card',
    component: 'CredentialCaptureCard',
    group: 'Chat',
    description:
      'An agent asks for a ticket connection in a chat, on all three apps. The same token type as Settings, and the same cloud id found from the site, with the steps to make the token under the fields. The token goes straight to the backend and never into the chat.',
    states: [
      {
        id: 'with-scopes',
        title: 'A token with scopes',
        description: 'The steps name each scope the token needs.',
        render: () => <Card />,
      },
      {
        id: 'finding',
        title: 'Finding the cloud id',
        render: () => <Card values={CARD_FILLED} cloudIdStatus="finding" />,
      },
      {
        id: 'found',
        title: 'The cloud id found',
        render: () => <Card values={{ ...CARD_FILLED, cloudId: CLOUD_ID }} cloudIdStatus="found" />,
      },
      {
        id: 'not-found',
        title: 'The site did not say',
        render: () => <Card values={CARD_FILLED} cloudIdStatus="failed" />,
      },
      {
        id: 'classic',
        title: 'A classic token',
        description: 'The classic steps, saying what a classic token cannot do.',
        render: () => <Card values={{ ...CARD_FILLED, tokenType: 'classic' }} />,
      },
      {
        id: 'steps-with-scopes',
        title: 'The steps for a token with scopes',
        description: 'Each scope by name, and what boards and sprints need on top.',
        render: () => (
          <Dock>
            <CredentialHelpPanel help={JIRA_SCOPED_TOKEN_HELP} startOpen />
          </Dock>
        ),
      },
      {
        id: 'steps-classic',
        title: 'The steps for a classic token',
        render: () => (
          <Dock>
            <CredentialHelpPanel help={JIRA_TOKEN_HELP} startOpen />
          </Dock>
        ),
      },
    ],
  },
]
