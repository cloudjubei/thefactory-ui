import { useEffect, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { FilesProvider, PROCESS_ACCEPT_REPORT_COPY, useProjects } from 'thefactory-ui/headless'
import ProcessPipeline from '../../src/web/compound/process/ProcessPipeline'
import { FAKE_PROJECT_ID } from '../../src/fakeBackend/fixtures/projects'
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
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { REPO_UNCHANGED_STATES } from './repoUnchangedSignOffFixtures'
import { OnFixtures, type FixtureRoutes } from './onFixtures'

function InProject({ children }: { children: ReactNode }) {
  const { projects, activeProjectId, setActiveProjectId } = useProjects()
  useEffect(() => {
    if (projects.length > 0 && activeProjectId !== FAKE_PROJECT_ID) {
      setActiveProjectId(FAKE_PROJECT_ID)
    }
  }, [projects, activeProjectId, setActiveProjectId])
  return activeProjectId === FAKE_PROJECT_ID ? children : null
}

/**
 * The routes a state's run reads. An approval being sent is never answered,
 * so the page stays on what it shows the moment Approve is pressed.
 */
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
    '/api/v1/projects/{projectId}/review-evidence/{evidenceId}/content': () => '',
    '/api/v1/process-runs/{runId}/ticket-post': () => ({ tickets: [] }),
    '/api/v1/process-runs/{runId}/diagnostics': () => ({}),
    '/api/v1/process-runs/{runId}/cleanup': () => ({ items: [], off: false }),
  }
}

function Run({ state }: { state: FakeRepoUnchangedState }) {
  return (
    <OnFixtures routes={routesOf(state)}>
      <FilesProvider>
        <MemoryRouter>
          <div className="h-[920px] w-full max-w-[1180px] overflow-auto">
            <InProject>
              <Click
                label={state.endsWith('approving') ? PROCESS_ACCEPT_REPORT_COPY.approve : undefined}
              >
                <ProcessPipeline runId={FAKE_REPO_UNCHANGED_RUN_IDS[state]} />
              </Click>
            </InProject>
          </div>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

export const REPO_UNCHANGED_SIGN_OFF_SCENES: Scene[] = [
  {
    id: 'repo-unchanged-sign-off',
    title: 'Sign-off that changes nothing in the repo',
    component: 'ProcessPipeline, RunReportReview, IntegrationResult, SignoffRecord',
    group: 'Process',
    wide: true,
    description:
      'A run that only gets something done — a comparison, a run-through, a report — signs off by being marked done, at once. The real ProcessPipeline on fixtures: a process that changes no repo, and a run whose work branch committed nothing, before, while and after it is approved.',
    states: REPO_UNCHANGED_STATES.map(({ state, title, description }) => ({
      id: state,
      title,
      description,
      render: () => <Run state={state} />,
    })),
  },
]
