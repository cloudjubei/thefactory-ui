import { useState, type ReactNode } from 'react'
import type { DeploymentRun } from 'thefactory-tools/types'
import {
  DEPLOYMENT_RELEASE_DEFAULT_PICK,
  useProviderConnections,
  useNewConnectionSources,
  type DeploymentReleasePick,
  type ProviderOAuthState,
} from 'thefactory-ui/headless'
import { NewConnectionForm, ProviderConnectionsSettings } from 'thefactory-ui/web'
import { FAKE_NPM_RELEASE_STEPS, fakeRecipe } from '../../src/fakeBackend/fixtures/deployments'
import { npmRuns } from '../../src/fakeBackend/fixtures/npmReleaseRuns'
import type { Scene, SceneState } from '../showcase/types'
import { KIND_CONNECTIONS, OnConnectionScope, connection } from './connectionScopeFixtures'
import { NPM_SIGN_IN_STANDINGS } from './npmSignInFixtures'
import { Project } from './deployment'
import { projectDeployment, recipeDraft } from './deploymentFixtures'

const PROJECT = 'thefactory-ui'
const NPM_RECIPE = fakeRecipe(FAKE_NPM_RELEASE_STEPS)
const noop = () => {}

const RUNS = npmRuns(PROJECT)

/** The start form with the version and dry run picked as a person picks them. */
function NpmStart({
  initial,
  runs,
}: {
  initial: Partial<DeploymentReleasePick>
  runs: DeploymentRun[]
}) {
  const [pick, setPick] = useState<DeploymentReleasePick>({
    ...DEPLOYMENT_RELEASE_DEFAULT_PICK,
    ...initial,
  })
  return (
    <Project
      deployment={projectDeployment({
        recipe: NPM_RECIPE,
        runs,
        release: pick,
        onRelease: (patch) => setPick((p) => ({ ...p, ...patch })),
      })}
    />
  )
}

const live = (run: DeploymentRun) => (
  <Project deployment={projectDeployment({ recipe: NPM_RECIPE, runs: [run, RUNS.pastDone] })} />
)

const PUBLISH_STATES: SceneState[] = [
  {
    id: 'start',
    title: 'Start: version on the step',
    description:
      'Patch, Minor, Major or Exact and Dry run inside the “Publish to npm” step; from → to read off the last release.',
    render: () => <NpmStart initial={{ bump: 'minor' }} runs={[RUNS.pastDone]} />,
  },
  {
    id: 'start-unknown',
    title: 'Start: first publish',
    description: 'No run has read the package yet: the bump is worked out from its package.json.',
    render: () => <NpmStart initial={{}} runs={[]} />,
  },
  {
    id: 'start-exact-bad',
    title: 'Start: exact version not a version',
    description: 'An exact version that is no version keeps Start off and says why.',
    render: () => <NpmStart initial={{ bump: 'exact', exact: '1.4' }} runs={[RUNS.pastDone]} />,
  },
  {
    id: 'start-dry-run',
    title: 'Start: dry run',
    description:
      'Dry run on: Start says so; the run builds and lists the files, publishes nothing.',
    render: () => (
      <NpmStart
        initial={{ bump: 'exact', exact: '1.0.0-rc.1', dryRun: true }}
        runs={[RUNS.pastDone]}
      />
    ),
  },
  {
    id: 'confirm',
    title: 'Confirm the publish',
    description:
      'In the step’s Needs-you box: the exact version, its tag, the commit and every file npm pack listed.',
    render: () => live(RUNS.confirm),
  },
  {
    id: 'approve',
    title: 'Approve the publish on npm',
    description:
      'An npm account with two-factor sign-in: npm holds the publish, and the step shows npm’s approval page to open in the browser. Once approved there, the publish carries on by itself.',
    render: () => live(RUNS.approve),
  },
  {
    id: 'bump',
    title: 'Published, bump dependents',
    description:
      'The output card under the publish step (package@version, tag, npm link); the bump confirm lists each project from → to.',
    render: () => live(RUNS.bump),
  },
  {
    id: 'done',
    title: 'Done',
    description: 'The release card stays under the publish step once the run ended.',
    render: () => live(RUNS.done),
  },
  {
    id: 'dry-run-done',
    title: 'Dry run ended',
    description: 'What it would publish; the steps after it skipped.',
    render: () => live(RUNS.dry),
  },
  {
    id: 'recipe-editor',
    title: 'Recipe editor: npm kinds',
    description: 'Publish to npm (folder, time limit) and Bump dependents (branch) as step kinds.',
    render: () => (
      <Project
        deployment={projectDeployment({ recipe: NPM_RECIPE })}
        draft={recipeDraft(FAKE_NPM_RELEASE_STEPS)}
      />
    ),
  },
]

const NPM_CONNECTION = connection('npm-main', 'npm', 'npm')

const NPM_REFUSED = connection('npm-acme', 'npm · npm.acme.dev', 'npm', {
  baseUrl: 'https://npm.acme.dev',
  scope: { groupIds: ['osc'] },
})

const CHECKS = {
  'POST /api/v1/provider-connections/{id}/check': ({ id }: Record<string, string>) =>
    id === 'npm-acme'
      ? {
          ok: false,
          error:
            'The npm registry at https://npm.acme.dev did not take the token: paste a new access token.',
          status: 401,
        }
      : { ok: true, username: 'kchmurzynski' },
}

function NewNpmConnection({ signIn }: { signIn?: ProviderOAuthState }) {
  const { connections, oauth, npmSignIn } = useProviderConnections()
  const sources = useNewConnectionSources()
  return (
    <div className="rounded-lg border border-(--border-subtle) p-4">
      <NewConnectionForm
        connections={connections}
        oauth={oauth}
        npmSignIn={npmSignIn}
        {...(signIn ? { initialNpmSignIn: signIn } : {})}
        sites={sources.sites}
        slackRedirectUrl={sources.slackRedirectUrl}
        onCreate={() => new Promise(noop)}
        onCancel={noop}
        initialKind="npm"
      />
    </div>
  )
}

const page = (node: ReactNode) => <div className="w-[760px] max-w-full p-4">{node}</div>

const CONNECTION_STATES: SceneState[] = [
  {
    id: 'add',
    title: 'Add: sign in with npm, or paste a token',
    description:
      'The New connection form on npm: “Sign in with npm” first (opens npm in the browser), then the token way with a link to npm’s token page and which token to make, and an optional registry for both.',
    render: () =>
      page(
        <OnConnectionScope connections={KIND_CONNECTIONS}>
          <NewNpmConnection />
        </OnConnectionScope>,
      ),
  },
  {
    id: 'sign-in-waiting',
    title: 'Sign in: waiting for the browser',
    description:
      'npm’s page is open in the person’s browser: the button says it waits; pressing it again shows the sign-in again. The app’s own sign-in view shows npm’s page to open again or close.',
    render: () =>
      page(
        <OnConnectionScope connections={KIND_CONNECTIONS}>
          <NewNpmConnection signIn={NPM_SIGN_IN_STANDINGS.waiting} />
        </OnConnectionScope>,
      ),
  },
  {
    id: 'sign-in-done',
    title: 'Sign in: signed in',
    description:
      'npm handed back the token: it is kept as an npm connection, checked, and shows in the list once Done closes the form.',
    render: () =>
      page(
        <OnConnectionScope connections={KIND_CONNECTIONS}>
          <NewNpmConnection signIn={NPM_SIGN_IN_STANDINGS['signed-in']} />
        </OnConnectionScope>,
      ),
  },
  {
    id: 'sign-in-failed',
    title: 'Sign in: failed',
    description:
      'The sign-in ended without a token (open too long, closed, npm said no): why, above the same form, to sign in again or paste a token.',
    render: () =>
      page(
        <OnConnectionScope connections={KIND_CONNECTIONS}>
          <NewNpmConnection signIn={NPM_SIGN_IN_STANDINGS.failed} />
        </OnConnectionScope>,
      ),
  },
  {
    id: 'rows',
    title: 'Rows: Check, Edit, Delete',
    description:
      'An npm connection is a normal row: its registry, Check, Edit and Delete. Check shows who the token signs in as, or what the registry said.',
    render: () =>
      page(
        <OnConnectionScope
          connections={[...KIND_CONNECTIONS, NPM_CONNECTION, NPM_REFUSED]}
          routes={CHECKS}
        >
          <ProviderConnectionsSettings />
        </OnConnectionScope>,
      ),
  },
]

export const NPM_PUBLISH_SCENES: Scene[] = [
  {
    id: 'deployment-npm-publish',
    title: 'Deployment · publish to npm',
    component: 'DeploymentProjectPage · DeploymentReleasePick · DeploymentReleaseCard',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'Design A “On the step”: the version and dry run on the Publish to npm step, the confirm in its Needs-you box, the published card under the step and the bump confirm. Runs from the fake backend.',
    states: PUBLISH_STATES,
  },
  {
    id: 'npm-connection',
    title: 'npm connection',
    component: 'ProviderConnectionsSettings · NewConnectionForm · NpmConnectionForm',
    group: 'Settings',
    description:
      'Design A “A kind of connection”: npm in the New connection form (sign in with npm, or a token from npm’s page), then a normal connection row with Check, Edit and Delete.',
    states: CONNECTION_STATES,
  },
]
