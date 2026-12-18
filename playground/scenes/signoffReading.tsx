import { useEffect, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  FIX_FIXED_TITLE,
  FilesProvider,
  RunNeedsYouProvider,
  SIGNOFF_EVIDENCE_PICK_HINT,
  evidenceChipToggle,
  isEvidenceChipSelected,
  openEvidenceChip,
  reviewTabOrder,
  reviewTabs,
  signoffEvidenceChips,
  signoffFixSentByLine,
  signoffFollowUpsView,
  signoffReportView,
  signoffStoryRowOrder,
  storyRefIn,
  useProjects,
  type RunNeedsYouActions,
  type VerifyReviewStatus,
} from 'thefactory-ui/headless'
import { ReferenceRenderingProvider, SignoffReportPanel } from 'thefactory-ui/web'

import CheckChip from '../../src/web/compound/chips/CheckChip'
import { DurCostChips, IdChip } from '../../src/web/compound/chat/signoff'
import StorySpecCard from '../../src/web/compound/process/signoff/StorySpecCard'
import DependencyBullet from '../../src/web/compound/stories/DependencyBullet'
import { IconChevronRight } from '../../src/web/icons'
import type { Scene } from '../showcase/types'
import { Click } from './clickOnce'
import { OnFixtures } from './onFixtures'
import {
  SIGNOFF_READING_ASKED,
  SIGNOFF_READING_FEATURE_ROWS,
  SIGNOFF_READING_FIX_ROWS,
  SIGNOFF_READING_FOLLOW_UPS,
  SIGNOFF_READING_PROJECT_ID,
  SIGNOFF_READING_REPORT,
  SIGNOFF_READING_ROUTES,
  SIGNOFF_READING_STORY,
  SIGNOFF_READING_STORY_REF,
} from './signoffReadingFixtures'

const noop = () => {}

const ACTIONS: RunNeedsYouActions = {
  resolutions: undefined,
  projectId: SIGNOFF_READING_PROJECT_ID,
  onDiscuss: noop,
  onResolve: noop,
}

function InProject({ children }: { children: ReactNode }) {
  const { setActiveProjectId } = useProjects()
  useEffect(() => setActiveProjectId(SIGNOFF_READING_PROJECT_ID), [setActiveProjectId])
  return children
}

function Page({ children }: { children: ReactNode }) {
  return (
    <OnFixtures routes={SIGNOFF_READING_ROUTES}>
      <FilesProvider>
        <MemoryRouter>
          <InProject>
            <ReferenceRenderingProvider projectId={SIGNOFF_READING_PROJECT_ID} onOpen={noop}>
              <RunNeedsYouProvider value={ACTIONS}>
                <div className="flex max-w-3xl flex-col gap-3 p-4">{children}</div>
              </RunNeedsYouProvider>
            </ReferenceRenderingProvider>
          </InProject>
        </MemoryRouter>
      </FilesProvider>
    </OnFixtures>
  )
}

function Spec() {
  return (
    <StorySpecCard
      storyRef={SIGNOFF_READING_STORY_REF}
      title={SIGNOFF_READING_STORY.title}
      description={SIGNOFF_READING_STORY.description}
      features={SIGNOFF_READING_ASKED}
      followUps={SIGNOFF_READING_FOLLOW_UPS}
    />
  )
}

type Row = {
  key: string
  chip: ReactNode
  title: string
  subLine: string | undefined
  line: string | undefined
  status: VerifyReviewStatus
  facts: { durationLabel: string | undefined; costLabel: string | undefined }
}

function rowsInOrder(): Row[] {
  const features = SIGNOFF_READING_FEATURE_ROWS.map((f) => {
    const feature = SIGNOFF_READING_ASKED.find((a) => a.id === f.id)
    return {
      startedAt: f.startedAt,
      row: {
        key: f.id,
        chip: (
          <DependencyBullet
            dependency={storyRefIn(SIGNOFF_READING_PROJECT_ID, SIGNOFF_READING_STORY.id, f.id)}
            interactive
          />
        ),
        title: feature?.title ?? f.id,
        subLine: undefined,
        line: f.line,
        status: f.status,
        facts: f.facts,
      },
    }
  })
  const fixes = SIGNOFF_READING_FIX_ROWS.map((f) => ({
    startedAt: f.startedAt,
    row: {
      key: f.key,
      chip: <IdChip kind="story">{f.label}</IdChip>,
      title: FIX_FIXED_TITLE(f.findings),
      subLine: signoffFixSentByLine(f),
      line: undefined,
      status: f.status,
      facts: f.facts,
    },
  }))
  return signoffStoryRowOrder(features, fixes).map((r) =>
    r.kind === 'feature' ? r.feature.row : r.fix.row,
  )
}

/** The story card as the sign-off draws it, its rows in the order they ran. */
function StoryCard() {
  return (
    <Page>
      <section className="rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
        <div className="border-b border-(--border-subtle) px-5 py-4">
          <Spec />
        </div>
        <div className="flex flex-col px-5 pb-2 pt-1">
          {rowsInOrder().map((row) => (
            <div key={row.key} className="border-b border-(--border-subtle) last:border-b-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {row.chip}
                    <span className="min-w-0 text-[13.5px] font-semibold text-(--text-primary)">
                      {row.title}
                    </span>
                  </div>
                  {row.subLine ? (
                    <span className="text-[12px] text-(--text-secondary)">{row.subLine}</span>
                  ) : null}
                  {row.line ? (
                    <span className="text-[12px] text-(--text-secondary)">{row.line}</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`badge badge--soft badge--sm ${row.status.tone === 'done' ? 'badge--done' : 'badge--review'}`}
                  >
                    {row.status.label}
                  </span>
                  <DurCostChips facts={row.facts} />
                  <span className="inline-flex size-7 items-center justify-center rounded-md border border-(--border-subtle) bg-(--surface-raised) text-(--text-secondary)">
                    <IconChevronRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </Page>
  )
}

const FOLLOW_UPS_LINE = signoffFollowUpsView(
  SIGNOFF_READING_STORY_REF,
  SIGNOFF_READING_FOLLOW_UPS,
)?.summary

function FollowUps({ open }: { open: boolean }) {
  return (
    <Page>
      <section className="rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-5 py-4">
        <Click label={open ? FOLLOW_UPS_LINE : undefined}>
          <Spec />
        </Click>
      </section>
    </Page>
  )
}

const TABS = reviewTabs({
  screens: 0,
  walkthroughs: 0,
  reports: 1,
  testCount: 214,
  testChecks: 1,
  buildChecks: 1,
  codeReviews: 1,
  changedFiles: undefined,
})
const CHIPS = signoffEvidenceChips([], TABS, reviewTabOrder('report'))

/** The evidence card: its chips, and the panel of the one picked — none until one is. */
function EvidenceCard({ picked }: { picked: string | undefined }) {
  const [chipKey, setChipKey] = useState(picked)
  const current = openEvidenceChip(CHIPS, chipKey)
  return (
    <Page>
      <section className="overflow-hidden rounded-xl border border-(--border-subtle) bg-(--surface-raised)">
        <div
          role="tablist"
          className={`flex flex-wrap items-center gap-2 px-5 ${current ? 'border-b border-(--border-subtle) py-3.5' : 'pb-2 pt-3.5'}`}
        >
          {CHIPS.map((chip) => (
            <CheckChip
              key={chip.key}
              row={chip.row}
              role="tab"
              selected={isEvidenceChipSelected(chip, chipKey, CHIPS)}
              onClick={() => setChipKey((now) => evidenceChipToggle(chip.key, now, CHIPS))}
            />
          ))}
        </div>
        {current ? (
          <div className="flex flex-col px-5 pb-5 pt-2">
            {current.target.kind === 'tab' && current.target.tab === 'report' ? (
              <SignoffReportPanel view={signoffReportView(SIGNOFF_READING_REPORT)} />
            ) : (
              <span className="pt-3 text-[12.5px] text-(--text-secondary)">
                {current.row.label}
              </span>
            )}
          </div>
        ) : (
          <div className="px-5 pb-3.5 text-[12.5px] text-(--text-muted)">
            {SIGNOFF_EVIDENCE_PICK_HINT}
          </div>
        )}
      </section>
    </Page>
  )
}

const REPORT_CHIP = CHIPS.find((c) => c.target.kind === 'tab' && c.target.tab === 'report')?.key

export const SIGNOFF_READING_SCENES: Scene[] = [
  {
    id: 'signoff-reading-order',
    title: 'Sign-off — story card and evidence in reading order',
    component: 'StorySpecCard, CheckChip (StorySignoffReview)',
    group: 'Process',
    description:
      'The sign-off reads top to bottom in the order the work happened. The story card lists its features and fix passes in one list by when each started, with no times shown; each fix pass is titled by what it fixed, and says what sent it back. Under the acceptance criteria one line counts the follow-ups a review filed, by status, and opens to their list. The evidence card starts with no chip picked.',
    states: [
      {
        id: 'rows-in-time-order',
        title: 'Features and fix passes interleaved',
        description:
          '#1 ran, then Fix · pass 1, then #2, then Fix · pass 2 — each fix pass titled “Fixed: …” with “Sent back by the code review” under it.',
        render: () => <StoryCard />,
      },
      {
        id: 'follow-ups-closed',
        title: 'Follow-ups line, closed',
        description:
          'The criteria cover the story’s two features only; one line under them reads “4 review follow-ups filed · 3 deferred”.',
        render: () => <FollowUps open={false} />,
      },
      {
        id: 'follow-ups-open',
        title: 'Follow-ups line, opened',
        description:
          'The line opened: a row per follow-up with its chip, the file it was filed for, its finding and its status.',
        render: () => <FollowUps open />,
      },
      {
        id: 'evidence-none-picked',
        title: 'Evidence chips, none picked',
        description:
          'The evidence card opens with its chips only and a muted “Pick one to open it”. Clicking a chip opens it; clicking it again closes it.',
        render: () => <EvidenceCard picked={undefined} />,
      },
      {
        id: 'evidence-report-picked',
        title: 'Report picked',
        description:
          'After clicking Report, or when a Needs-you link focuses it: the Report opens under the chips.',
        render: () => <EvidenceCard picked={REPORT_CHIP} />,
      },
    ],
  },
]
