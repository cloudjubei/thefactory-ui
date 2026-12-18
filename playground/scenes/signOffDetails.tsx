import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AppSettingsProvider,
  AuthProvider,
  FilesProvider,
  ProjectsProvider,
  SIGN_OFF_FILE_TEXT,
  parkOwnAnswerChoice,
  processParkAnswersView,
  processSignOffBaseBesideAnswers,
  type SyncKVStorage,
} from 'thefactory-ui/headless'
import ToneBadge from '../../src/web/compound/chips/ToneBadge'
import NamedLandingForm from '../../src/web/compound/process/NamedLandingForm'
import ParkAnswers from '../../src/web/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/web/compound/process/RunNeedsYouCard'
import { RunSignoffBaseCard } from '../../src/web/compound/process/RunSignoffBase'
import SignOffFileAdd from '../../src/web/compound/process/signoff/SignOffFileAdd'
import SignoffCarriedCard from '../../src/web/compound/process/signoff/SignoffCarriedCard'
import SignoffDecisionList from '../../src/web/compound/process/signoff/SignoffDecisionList'
import SignoffDetails, {
  DroppedChangeGroups,
  OutsideScopeFiles,
} from '../../src/web/compound/process/signoff/SignoffDetails'
import { REVIEW_TONE_BADGE } from '../../src/web/compound/process/signoff/tones'
import { IdChip } from '../../src/web/compound/chat/signoff'
import type { Scene } from '../showcase/types'
import { HOST_PROOF_SIGN_OFF_FILES } from './hostProofFixtures'
import {
  SIGN_OFF_ACTIONS_FINDING,
  SIGN_OFF_ACTIONS_STATES,
  signOffActionsBaseRows,
  signOffActionsHolds,
} from './signOffActionsFixtures'
import {
  SIGN_OFF_BUILD_TO_TRY,
  SIGN_OFF_DETAILS_ATTENTION,
  SIGN_OFF_DETAILS_DROPPED,
  SIGN_OFF_DETAILS_FEATURE_ROW,
  SIGN_OFF_DETAILS_NAMED,
  SIGN_OFF_DETAILS_OUTSIDE_SCOPE,
  SIGN_OFF_DETAILS_RUN_ID,
  SIGN_OFF_DETAILS_VIEW,
  SIGN_OFF_NOTHING_TO_TRY,
} from './signOffDetailsFixtures'

const noop = () => {}
const MEMORY: SyncKVStorage = { get: () => null, set: noop, keys: () => [] }
const NO_TOKEN = { read: () => null, write: noop }

/** Signed out with no backend: nothing is read, so each state draws only what it is given. */
function frame(children: ReactNode): ReactNode {
  return (
    <AuthProvider storage={NO_TOKEN}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        <AppSettingsProvider storage={MEMORY}>
          <ProjectsProvider>
            <FilesProvider>
              <MemoryRouter>
                <div className="flex max-w-[860px] flex-col gap-4 pb-4">{children}</div>
              </MemoryRouter>
            </FilesProvider>
          </ProjectsProvider>
        </AppSettingsProvider>
      </ApiProvider>
    </AuthProvider>
  )
}

type CardState = { details: 'closed' | 'open'; named?: 'line' | 'form' }

function SignOffCard({ details, named }: CardState) {
  const { source, choices, manager } = SIGN_OFF_ACTIONS_STATES['conflicts-manager']
  const [selected, setSelected] = useState<string | undefined>()
  const holds = signOffActionsHolds(source)
  const answers = processParkAnswersView(choices, manager, selected, holds)
  const rows = processSignOffBaseBesideAnswers(signOffActionsBaseRows(source), choices, holds)
  const open = details === 'open'
  return (
    <RunNeedsYouCard
      tone="review"
      finding={SIGN_OFF_ACTIONS_FINDING}
      where={<ToneBadge tone="review">Partly proven · 0/1</ToneBadge>}
      onAskManager={noop}
    >
      <div className="text-[17px] font-semibold leading-snug text-(--text-primary)">
        0 of 1 feature proven · 1 accepted by you
      </div>
      <RunSignoffBaseCard rows={rows} onBringIn={noop} />
      <ManagerLine view={manager} />
      <ParkAnswers
        view={answers}
        onSelect={setSelected}
        onSend={noop}
        {...(parkOwnAnswerChoice(choices) ? { onOwnAnswer: noop } : {})}
        {...(named
          ? {
              beforeAlso: (
                <NamedLandingForm
                  action={SIGN_OFF_DETAILS_NAMED}
                  entry="line"
                  {...(named === 'form' ? { initialText: '' } : {})}
                />
              ),
            }
          : {})}
      />
      <SignoffDetails
        view={SIGN_OFF_DETAILS_VIEW}
        {...(open ? { startOpen: ['scope', 'accepted', 'files'] as const } : {})}
        bodies={{
          scope: <OutsideScopeFiles files={SIGN_OFF_DETAILS_OUTSIDE_SCOPE} />,
          accepted: (
            <div className="flex flex-col gap-3">
              <SignoffDecisionList
                items={SIGN_OFF_DETAILS_ATTENTION}
                onOpenPair={noop}
                onShowSection={noop}
                onRequestImage={noop}
              />
              <DroppedChangeGroups
                groups={SIGN_OFF_DETAILS_DROPPED}
                projectId="thefactory-tools"
                filesOpen={open}
              />
            </div>
          ),
          files: (
            <SignOffFileAdd
              places={[
                {
                  key: SIGN_OFF_DETAILS_RUN_ID,
                  label: SIGN_OFF_FILE_TEXT.add,
                  target: { kind: 'run', runId: SIGN_OFF_DETAILS_RUN_ID },
                },
              ]}
              files={HOST_PROOF_SIGN_OFF_FILES}
              proof={{ features: [{ id: 'f1', title: 'thefactory-tools uses thefactory-video' }] }}
            />
          ),
        }}
      />
    </RunNeedsYouCard>
  )
}

/** The feature row of the story card as the sign-off draws it, with its "Not proven" line. */
function FeatureRow({ notProven }: { notProven: readonly string[] }) {
  const view = SIGN_OFF_DETAILS_FEATURE_ROW
  return (
    <section className="rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-5 py-1">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <IdChip kind="story">{view.label}</IdChip>
            <span className="min-w-0 text-[13.5px] font-semibold text-(--text-primary)">
              {view.title}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
            <span className="text-(--text-secondary)">Proof plan</span>
            {view.proofChips.map((chip) => (
              <span
                key={chip.key}
                title={chip.detail}
                className={`badge badge--soft badge--sm ${REVIEW_TONE_BADGE[chip.tone]}`}
              >
                {chip.label} {chip.mark}
              </span>
            ))}
            {view.criteriaLine ? (
              <span className="text-(--text-secondary)">· {view.criteriaLine}</span>
            ) : null}
          </div>
          {notProven.map((line) => (
            <span key={line} className="text-[12.5px] text-(--status-review-soft-fg)">
              {line}
            </span>
          ))}
        </div>
        <span className="badge badge--soft badge--sm badge--review">{view.status.label}</span>
      </div>
    </section>
  )
}

/**
 * The sign-off card leads with the decision: badge row, Asks, headline, the
 * conflicts box, the manager and the answers, then one folded Details section.
 */
export const SIGN_OFF_DETAILS_SCENES: Scene[] = [
  {
    id: 'sign-off-details',
    title: 'Sign-off: decision first, the rest in Details',
    component:
      'RunNeedsYouCard · RunSignoffBaseCard · ParkAnswers · SignoffDetails · DroppedChangeGroups · NamedLandingForm · SignoffCarriedCard',
    group: 'Process',
    description:
      'A story sign-off (run b2dd6473) whose branch conflicts with dev. Under the answers sits one closed Details section: Outside the feature’s scope, Accepted by you (the feature carried past Verify and the merge that dropped 14 files on purpose, once, files behind Show files), and Files and proof. "Already merged this another way?" is a quiet line under the answers. With nothing to try, the unproven point sits on its feature row instead of a Try these card.',
    states: [
      {
        id: 'details-closed',
        title: 'Conflicts with dev, Details closed',
        description:
          'The card reads badge row, Asks, headline, conflicts box, Manager, answers; Details stays closed, its line naming what it holds.',
        render: () => frame(<SignOffCard details="closed" />),
      },
      {
        id: 'details-open',
        title: 'Details opened',
        description:
          'Each row opened: the 86 files outside scope; #168.1 accepted without Verify and Merge 109308f: 14 files dropped on purpose (6 of the work’s, 8 of dev’s), its reason once and each file with the side it kept; Add a file · Add proof.',
        render: () => frame(<SignOffCard details="open" />),
      },
      {
        id: 'merged-another-way',
        title: 'Merged another way, offered at the sign-off',
        description:
          'A muted line under the answers, above Also: "Already merged this another way? Point to the commit". Nothing of it at the page bottom.',
        render: () => frame(<SignOffCard details="closed" named="line" />),
      },
      {
        id: 'merged-another-way-open',
        title: 'Point to the commit, opened',
        description: 'The same form opens in place, under the line.',
        render: () => frame(<SignOffCard details="closed" named="form" />),
      },
      {
        id: 'nothing-to-try',
        title: 'No build to try: Not proven on the feature',
        description:
          'No try-build is offered and no screens are needed, so there is no Try these card: the point shows on #168.1 under its proof plan as "Not proven: …".',
        render: () =>
          frame(
            <>
              <FeatureRow notProven={SIGN_OFF_NOTHING_TO_TRY.notProven.f1 ?? []} />
              {SIGN_OFF_NOTHING_TO_TRY.carried ? (
                <SignoffCarriedCard view={SIGN_OFF_NOTHING_TO_TRY.carried} />
              ) : null}
            </>,
          ),
      },
      {
        id: 'build-to-try',
        title: 'A build to try: Try these stays',
        description: 'With a build offered, the card stays as it was and the row has no line.',
        render: () =>
          frame(
            <>
              <FeatureRow notProven={SIGN_OFF_BUILD_TO_TRY.notProven.f1 ?? []} />
              {SIGN_OFF_BUILD_TO_TRY.carried ? (
                <SignoffCarriedCard view={SIGN_OFF_BUILD_TO_TRY.carried} />
              ) : null}
            </>,
          ),
      },
    ],
  },
]
