import type { ReactNode } from 'react'
import { processAnswerPendingLine } from 'thefactory-ui/headless'
// Not on the package's public surface: the reviews draw them themselves. The showcase reaches into
// the source for them, as the playground renders the library from source anyway.
import AnswerPendingLine from '../../src/web/compound/process/AnswerPendingLine'
import IntegrationChooser from '../../src/web/compound/process/IntegrationChooser'
import type { Scene } from '../showcase/types'

const noop = () => {}
const WORK_BRANCH = {
  name: 'factory/review-evidence-knowledge-media-and-sign-off-5db1f3c1',
  baseRef: 'main',
}

function ReviewCard({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-[560px] max-w-full flex-col gap-3 rounded-xl border border-(--status-review-soft-border) bg-(--surface-raised) p-4">
      <div className="text-[17px] font-semibold leading-snug text-(--text-primary)">
        Ready to approve — every check passed
      </div>
      {children}
    </div>
  )
}

function ChooserBelowTheFold() {
  return (
    <div className="mx-auto h-[420px] w-[600px] max-w-full overflow-y-auto rounded-lg border border-(--border-subtle) bg-(--surface-base) p-4">
      <div className="flex h-[520px] items-start text-[12.5px] text-(--text-muted)">
        The review’s evidence, above the answers.
      </div>
      <ReviewCard>
        <div className="rounded-lg border border-(--status-review-soft-border) bg-(--status-review-soft-bg) p-3">
          <IntegrationChooser
            runId="5db1f3c1-2d6c-4a47-9814-5fe2bd529d5f"
            workBranch={WORK_BRANCH}
            onChoose={noop}
            onCancel={noop}
          />
        </div>
      </ReviewCard>
    </div>
  )
}

export const SIGNOFF_ANSWER_IN_VIEW_SCENES: Scene[] = [
  {
    id: 'signoff-answer-in-view',
    title: 'Sign-off — the answer never goes quiet',
    component: 'IntegrationChooser, AnswerPendingLine (StorySignoffReview, RunReportReview)',
    group: 'Process',
    description:
      'Approving work that merges asks how it comes in. That chooser scrolls itself fully into view and takes the focus as it opens, again as a way is picked and as its details load, so the next thing to decide is never off screen. Once the decision is sent, a live “Approving…” line stands in place of the answers until the host replies; a refusal brings the chooser back with its reason.',
    states: [
      {
        id: 'chooser-in-view',
        title: 'Chooser opens in view',
        description:
          'Opened far down a long review: the box scrolls on its own until the whole chooser shows, and the focus is on it.',
        render: () => <ChooserBelowTheFold />,
      },
      {
        id: 'approving',
        title: 'Approval on its way',
        description:
          'The decision is sent: the answers give way to “Approving…” with a spinner, read out as it appears, until the run moves on.',
        render: () => (
          <ReviewCard>
            <AnswerPendingLine line={processAnswerPendingLine({ choice: 'approve' }, {})} />
          </ReviewCard>
        ),
      },
    ],
  },
]
