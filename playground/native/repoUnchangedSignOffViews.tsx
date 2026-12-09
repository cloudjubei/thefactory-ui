import { View } from 'react-native'
import { PROCESS_ACCEPT_REPORT_COPY } from 'thefactory-ui/headless'
import ProcessPipeline from '../../src/native/compound/process/ProcessPipeline'
import {
  fakeRepoUnchangedIntegrationOptions,
  fakeRepoUnchangedRun,
  type FakeRepoUnchangedState,
} from '../../src/fakeBackend/fixtures/repoUnchangedRun'
import { FAKE_REPO_UNCHANGED_RUN_IDS } from '../../src/fakeBackend/fixtures/repoUnchangedRunConstants'
import {
  FAKE_VARIANT_TEXTS,
  fakeVariantChildRun,
  fakeVariantEvidence,
} from '../../src/fakeBackend/fixtures/variantRun'
import { Click } from '../scenes/clickOnce'
import { OnFixtures, type FixtureRoutes } from '../scenes/onFixtures'
import { REPO_UNCHANGED_STATES } from '../scenes/repoUnchangedSignOffFixtures'
import type { NativeView } from './views'

const stateOf = (address: URLSearchParams): FakeRepoUnchangedState =>
  REPO_UNCHANGED_STATES.find((one) => one.state === address.get('state'))?.state ?? 'repo-free'

function routesOf(state: FakeRepoUnchangedState): FixtureRoutes {
  const runId = FAKE_REPO_UNCHANGED_RUN_IDS[state]
  return {
    '/api/v1/process-runs/{runId}': (params) =>
      params.runId === runId
        ? fakeRepoUnchangedRun(state)
        : fakeVariantChildRun(
            'done',
            (params.runId ?? '').replace('run-variant-', '') as 'current' | 'short' | 'morning',
          ),
    '/api/v1/process-runs/{runId}/evidence': () => fakeVariantEvidence('done'),
    '/api/v1/process-runs/{runId}/integration-options': () =>
      fakeRepoUnchangedIntegrationOptions(state),
    'POST /api/v1/process-runs/{runId}/resume': () => new Promise(() => {}),
    'POST /api/v1/projects/{projectId}/review-evidence/texts': (_, __, body) =>
      ((body as { ids?: string[] })?.ids ?? []).flatMap((id) =>
        FAKE_VARIANT_TEXTS[id] ? [{ id, text: FAKE_VARIANT_TEXTS[id] }] : [],
      ),
    '/api/v1/process-runs/{runId}/ticket-post': () => ({ tickets: [] }),
    '/api/v1/process-runs/{runId}/diagnostics': () => ({}),
    '/api/v1/process-runs/{runId}/cleanup': () => ({ items: [], off: false }),
  }
}

/**
 * A sign-off that changes nothing in the repo, on a phone, in each state of the
 * web scene `repo-unchanged-sign-off` (`?state=repo-free`, `repo-free-approving`,
 * `repo-free-approved`, `committed-nothing`, `committed-nothing-approving`,
 * `committed-nothing-approved`, `committed-nothing-old`): marked done at once,
 * with no merge words, no way to choose and no commit named.
 */
export const REPO_UNCHANGED_SIGN_OFF_VIEWS: NativeView[] = [
  {
    id: 'repo-unchanged-sign-off',
    title: 'A sign-off that changes nothing in the repo',
    render: (address) => {
      const state = stateOf(address)
      return (
        <OnFixtures routes={routesOf(state)}>
          <Click
            label={state.endsWith('approving') ? PROCESS_ACCEPT_REPORT_COPY.approve : undefined}
          >
            <View style={{ flex: 1, width: 390, maxWidth: '100%' }}>
              <ProcessPipeline runId={FAKE_REPO_UNCHANGED_RUN_IDS[state]} />
            </View>
          </Click>
        </OnFixtures>
      )
    },
  },
]
