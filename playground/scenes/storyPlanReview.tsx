import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import type { Feature } from 'thefactory-tools/types'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  storyReadinessView,
  type StoryPlanReview,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import StatusControl from '../../src/web/compound/StatusControl'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import StoryReadinessBadge from '../../src/web/compound/stories/StoryReadinessBadge'
import StoryPlanFeatureMark from '../../src/web/compound/stories/storyPlan/StoryPlanFeatureMark'
import StoryPlanFeatureReview from '../../src/web/compound/stories/storyPlan/StoryPlanFeatureReview'
import StoryPlanHiddenNote from '../../src/web/compound/stories/storyPlan/StoryPlanHiddenNote'
import StoryPlanNewFeatureRow from '../../src/web/compound/stories/storyPlan/StoryPlanNewFeatureRow'
import StoryPlanOverviewMark from '../../src/web/compound/stories/storyPlan/StoryPlanOverviewMark'
import StoryPlanOverviewReview from '../../src/web/compound/stories/storyPlan/StoryPlanOverviewReview'
import StoryPlanStrip from '../../src/web/compound/stories/storyPlan/StoryPlanStrip'
import {
  storyPlanRowProps,
  storyPlanTitleStyle,
} from '../../src/web/compound/stories/storyPlan/storyPlanRow'
import type { Scene } from '../showcase/types'
import { useDemoStoryPlanReview, type PlanReviewStart } from './storyPlanReviewDemo'
import { planReviewFeatures } from './storyPlanReviewFixtures'

const noop = () => {}
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

function Page({ children, width }: { children: ReactNode; width: number }) {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div style={{ maxWidth: width }}>{children}</div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

function FeatureRow({
  review,
  feature,
  index,
}: {
  review: StoryPlanReview
  feature: Feature
  index: number
}) {
  return (
    <li className="feature-item">
      <div className="feature-row" {...storyPlanRowProps(review, feature.id)}>
        <div className="col col-id">
          <span className="id-chip">{index}</span>
          <StatusControl status={feature.status} onChange={noop} />
        </div>
        <div className="col col-title">
          <span className="title-text" style={storyPlanTitleStyle(review, feature.id)}>
            {feature.title}
          </span>
          <StoryPlanFeatureMark review={review} featureId={feature.id} />
        </div>
        <div className="col col-description">{feature.description}</div>
        <StoryPlanFeatureReview review={review} featureId={feature.id} />
      </div>
    </li>
  )
}

/**
 * The story page as the apps lay it out, its plan reviewed in place: the
 * header (its plan pill and readiness held while the plan waits), the strip,
 * Overview with the plan's mark, and the feature list with the plan's marks,
 * questions and new features — "Not done" filtering the rest as on the page.
 */
export function StoryPlanPageDemo({ start, width }: { start: PlanReviewStart; width?: number }) {
  const review = useDemoStoryPlanReview(start)
  const features = planReviewFeatures(!!start.big)
  const story = {
    status: 'pending' as const,
    description: 'Keep the tools checks green.',
    plan: '1. Fix the failing tests.',
    features: features.map((f) => ({ ...f, acceptance: 'Works.', plan: '1.', context: ['src'] })),
  }
  return (
    <Page width={width ?? 1180}>
      <div
        className="story-details flex min-w-0 flex-col rounded-lg"
        style={{ background: 'var(--surface-base)' }}
      >
        <header className="details-header shrink-0">
          <div className="details-header__bar flex flex-wrap items-start gap-3">
            <div className="col col-id flex flex-col items-center gap-1">
              <span className="id-chip">1</span>
              <StatusControl status="pending" onChange={noop} />
              {review.waiting ? null : <ToneBadge tone="running">Running</ToneBadge>}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <h1 className="details-title">Ongoing improvements</h1>
              {review.waiting ? null : <StoryReadinessBadge view={storyReadinessView(story)} />}
            </div>
          </div>
        </header>
        <StoryPlanStrip review={review} onOpenRun={noop} />
        <main className="details-content flex flex-col gap-3 p-3">
          <section className="panel">
            <div className="section-header flex items-center gap-2">
              <h2 className="section-title">Overview</h2>
              <StoryPlanOverviewMark review={review} />
            </div>
            <StoryPlanOverviewReview review={review} />
          </section>
          <section className="panel flex flex-col">
            <div className="section-header flex items-center gap-2">
              <h2 className="section-title">Features</h2>
              <div className="ml-auto" />
              <StoryPlanHiddenNote review={review} />
            </div>
            <ul className="features-list" aria-label="Features">
              {features.map((f, i) =>
                review.shows(f.id, f.status !== 'done') ? (
                  <FeatureRow key={f.id} review={review} feature={f} index={i + 1} />
                ) : null,
              )}
              {review.view?.newFeatures.map((f) => (
                <li key={f.id} className="feature-item">
                  <StoryPlanNewFeatureRow review={review} feature={f} />
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </Page>
  )
}

const state = (
  id: string,
  title: string,
  description: string,
  start: PlanReviewStart,
  width?: number,
) => ({
  id,
  title,
  description,
  render: () => <StoryPlanPageDemo start={start} {...(width ? { width } : {})} />,
})

export const STORY_PLAN_REVIEW_SCENES: Scene[] = [
  {
    id: 'story-plan-review',
    title: 'Story page: reviewing a story’s plan',
    component:
      'StoryPlanStrip · StoryPlanFeatureMark · StoryPlanFeatureReview · StoryPlanQuestion · StoryPlanNewFeatureRow · StoryPlanOverviewMark · StoryPlanOverviewReview · StoryPlanHiddenNote',
    group: 'Project',
    kind: 'screen',
    wide: true,
    description:
      'While a story’s planning run waits at its plan gate, the plan is reviewed on the story page itself. The header holds its plan pill and readiness until the decision. Under it a strip on the review ground: Review the plan, how many planner questions are left (a press outlines the first), Open the planning run, and Reject, Request changes (a note for the planner) and Approve plan. Its second line counts what the plan does as coloured text — already built first, then new features, changed, dropped, the story’s own fields written — each jumping to its first item, then the unchanged count and Only what the plan changes, on to start; under it, each feature (or the story) the planner found already built, with where it is. In the list, new features show in place on the soft new ground, changed ones say what the plan writes with Show what changes opening each field before and after, dropped ones are struck through; the planner’s questions sit on the feature they are about as rows of answers, each saying what picking it does, or the person’s own words. A decision shows at once as one quiet line, the pill and readiness back.',
    states: [
      state(
        'waiting-big',
        'Plan waiting: a 64-feature story',
        'Only what the plan changes is on: the changed, dropped and new features with their questions, 62 unchanged hidden.',
        { big: true },
      ),
      state(
        'waiting-small',
        'Plan waiting: a six-feature story',
        'The same review on a small story, with a question about the story as a whole under Overview.',
        {},
      ),
      state(
        'already-built',
        'A feature already built',
        'The planner found a feature already built: “1 already built” leads the counts in orange and jumps to it, and the line under the strip says which feature and where it is, so the person sees it before anything is built again.',
        { built: true },
      ),
      state(
        'all-features',
        'Every feature shown',
        'Only what the plan changes switched off: every not-done feature shows, the plan’s marks on its own.',
        { big: true, only: false },
      ),
      state(
        'changed-open',
        'A changed feature opened',
        'Show what changes opens each field the plan writes, before and after side by side.',
        { open: ['tests'] },
      ),
      state(
        'overview-open',
        'Overview’s plan change opened',
        'Plan written on Overview opens what the plan writes on the story itself.',
        { overviewOpen: true },
      ),
      state(
        'questions-answered',
        'Questions answered',
        'Every question answered: Answered on each, the strip says Questions answered.',
        { answers: 'answered' },
      ),
      state(
        'own-words',
        'An answer in the person’s own words',
        'One answer written in the person’s own words, another question’s own-words field open.',
        { answers: 'own', ownOpen: ['q-watcher'] },
      ),
      state(
        'note-open',
        'Request changes: the note',
        'Request changes opens the note for the planner: What should the plan change? Send to the planner.',
        { noteOpen: true },
      ),
      state(
        'approved',
        'Approved',
        'One quiet line: Approved: the features are written and the work run starts. The pill and readiness are back.',
        { stage: 'approved' },
      ),
      state('rejected', 'Rejected', 'One quiet line: Rejected: the story stays as it was.', {
        stage: 'rejected',
      }),
      state(
        'changes-sent',
        'Changes requested',
        'One quiet line: sent back to the planner with the note; a new plan comes here.',
        { stage: 'revising' },
      ),
      state('planning', 'Planning', 'Before the plan waits: a planner is drafting it.', {
        stage: 'planning',
      }),
      state('phone', 'Phone width', 'The strip wraps at a phone’s width on the web.', {}, 390),
    ],
  },
]
