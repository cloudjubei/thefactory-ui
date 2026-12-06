import { useEffect, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  RunNeedsYouProvider,
  SIGNOFF_SPEC_CRITERIA_CHIP,
  signoffReportView,
  useProjects,
  type RunNeedsYouActions,
} from 'thefactory-ui/headless'
import {
  AcceptanceOutsideNotice,
  ReferenceRenderingProvider,
  SignoffReportPanel,
} from 'thefactory-ui/web'

import StorySpecCard from '../../src/web/compound/process/signoff/StorySpecCard'
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures } from './onFixtures'
import {
  PROOF_SCOPE_ACCEPTANCE,
  PROOF_SCOPE_FEATURES,
  PROOF_SCOPE_OUTSIDE,
  PROOF_SCOPE_PROJECT_ID,
  PROOF_SCOPE_REPORT,
  PROOF_SCOPE_ROUTES,
  PROOF_SCOPE_STORY,
  PROOF_SCOPE_STORY_REF,
} from './proofScopeFixtures'

const noop = () => {}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(PROOF_SCOPE_PROJECT_ID), [setActiveProjectId])
  return children
}

const ACTIONS: RunNeedsYouActions = {
  resolutions: undefined,
  projectId: PROOF_SCOPE_PROJECT_ID,
  onDiscuss: noop,
  onResolve: noop,
}

function Page({ children }: { children: ReactNode }) {
  return (
    <OnFixtures routes={PROOF_SCOPE_ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <ReferenceRenderingProvider projectId={PROOF_SCOPE_PROJECT_ID} onOpen={noop}>
              <div className="flex max-w-2xl flex-col gap-3 p-4">{children}</div>
            </ReferenceRenderingProvider>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

function Report() {
  return (
    <Page>
      <RunNeedsYouProvider value={ACTIONS}>
        <SignoffReportPanel view={signoffReportView(PROOF_SCOPE_REPORT)} />
      </RunNeedsYouProvider>
    </Page>
  )
}

function Criteria() {
  return (
    <Page>
      <Click label={SIGNOFF_SPEC_CRITERIA_CHIP}>
        <StorySpecCard
          storyRef={PROOF_SCOPE_STORY_REF}
          title={PROOF_SCOPE_STORY.title}
          description={PROOF_SCOPE_STORY.description}
          features={PROOF_SCOPE_FEATURES}
        />
      </Click>
    </Page>
  )
}

function FeatureAcceptance() {
  return (
    <Page>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-(--text-primary)">Acceptance Criteria</span>
        <textarea
          readOnly
          rows={4}
          value={PROOF_SCOPE_ACCEPTANCE}
          className="rounded-md border border-(--border-subtle) bg-(--surface-base) px-3 py-2 text-[13px] text-(--text-primary)"
        />
      </label>
      <AcceptanceOutsideNotice lines={PROOF_SCOPE_OUTSIDE} />
    </Page>
  )
}

export const PROOF_SCOPE_SCENES: Scene[] = [
  {
    id: 'proof-in-its-project',
    title: 'Proof stays in its project',
    component: 'SignoffReportPanel, StorySpecCard, AcceptanceCriteriaList, AcceptanceOutsideNotice',
    group: 'Process',
    description:
      'A run is judged on its own project’s proof. Work another project owns is a pointer to that project’s story: marked → in How it was proven, the story as its chip, never a gap or a Needs-you card. A feature’s acceptance points another project owns each get a warning naming that project.',
    states: [
      {
        id: 'report-pointer',
        title: 'Report with a pointer',
        description:
          'A sign-off with three proof lines of its own, all proven, and a → pointer to Overseer Web’s story, shown as that story’s chip with its title. Needs you keeps only this project’s own decision.',
        render: () => <Report />,
      },
      {
        id: 'criteria-outside',
        title: 'Criteria other projects own, marked',
        description:
          'The story spec’s criteria open: the two points other projects own are marked under them — Belongs to TheFactory Backend, Belongs to Overseer Web.',
        render: () => <Criteria />,
      },
      {
        id: 'feature-acceptance',
        title: 'Under a feature’s acceptance',
        description:
          'How the feature form shows it: the acceptance as written, then a warning per point another project owns.',
        render: () => <FeatureAcceptance />,
      },
    ],
  },
]
