import { useEffect, type ReactNode } from 'react'
import { View } from 'react-native'
import { MemoryRouter } from 'react-router-dom'
import {
  FilesProvider,
  RunNeedsYouProvider,
  SIGNOFF_SPEC_CRITERIA_CHIP,
  signoffReportView,
  useProjects,
  type RunNeedsYouActions,
} from 'thefactory-ui/headless'

import ReferenceRenderingProvider from '../../src/native/compound/ReferenceRenderingProvider'
import StorySpecCard from '../../src/native/compound/process/signoff/StorySpecCard'
import SignoffReportPanel from '../../src/native/compound/process/signoff/SignoffReportPanel'
import FeatureForm from '../../src/native/compound/stories/FeatureForm'
import { Click } from '../scenes/clickOnce'
import { OnFixtures } from '../scenes/onFixtures'
import {
  PROOF_SCOPE_ACCEPTANCE,
  PROOF_SCOPE_FEATURES,
  PROOF_SCOPE_OUTSIDE,
  PROOF_SCOPE_PROJECT_ID,
  PROOF_SCOPE_REPORT,
  PROOF_SCOPE_ROUTES,
  PROOF_SCOPE_STORY,
  PROOF_SCOPE_STORY_REF,
} from '../scenes/proofScopeFixtures'
import type { NativeView } from './views'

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

function Phone({ children }: { children: ReactNode }) {
  return (
    <OnFixtures routes={PROOF_SCOPE_ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <ReferenceRenderingProvider projectId={PROOF_SCOPE_PROJECT_ID} onOpen={noop}>
              <View style={{ width: 390, maxWidth: '100%', gap: 12, padding: 12 }}>{children}</View>
            </ReferenceRenderingProvider>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

function ProofInItsProject({ state }: { state: string | null }) {
  if (state === 'criteria-outside') {
    return (
      <Phone>
        <Click label={SIGNOFF_SPEC_CRITERIA_CHIP}>
          <StorySpecCard
            projectId={PROOF_SCOPE_PROJECT_ID}
            storyRef={PROOF_SCOPE_STORY_REF}
            title={PROOF_SCOPE_STORY.title}
            description={PROOF_SCOPE_STORY.description}
            features={PROOF_SCOPE_FEATURES}
          />
        </Click>
      </Phone>
    )
  }
  if (state === 'feature-acceptance') {
    return (
      <Phone>
        <FeatureForm
          stories={[]}
          initialValues={{
            title: PROOF_SCOPE_FEATURES[0].title,
            acceptance: PROOF_SCOPE_ACCEPTANCE,
          }}
          acceptanceOutside={PROOF_SCOPE_OUTSIDE}
          onSubmit={noop}
        />
      </Phone>
    )
  }
  return (
    <Phone>
      <RunNeedsYouProvider value={ACTIONS}>
        <SignoffReportPanel view={signoffReportView(PROOF_SCOPE_REPORT)} />
      </RunNeedsYouProvider>
    </Phone>
  )
}

/**
 * Proof stays in its project, on a phone. `?view=proof-in-its-project` is a UI
 * library's report with a → pointer to the app's story, shown as its chip, and no Needs-you card
 * for it. `&state=criteria-outside` opens the story spec's criteria with a
 * warning per point another project owns; `&state=feature-acceptance` shows
 * those warnings under the feature form's acceptance.
 */
export const PROOF_SCOPE_VIEWS: NativeView[] = [
  {
    id: 'proof-in-its-project',
    title: 'Proof stays in its project',
    render: (address) => <ProofInItsProject state={address.get('state')} />,
  },
]
