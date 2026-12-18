import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  SIGN_OFF_FILE_TEXT,
  parkOwnAnswerChoice,
  processParkAnswersView,
  processSignOffBaseBesideAnswers,
} from 'thefactory-ui/headless'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import { IdChip } from '../../src/native/compound/chat/signoff'
import NamedLandingForm from '../../src/native/compound/process/NamedLandingForm'
import ParkAnswers from '../../src/native/compound/process/ParkAnswers'
import RunNeedsYouCard, { ManagerLine } from '../../src/native/compound/process/RunNeedsYouCard'
import { RunSignoffBaseCard } from '../../src/native/compound/process/RunSignoffBase'
import Pill from '../../src/native/compound/process/signoff/Pill'
import SignOffFileAdd from '../../src/native/compound/process/signoff/SignOffFileAdd'
import SignoffCarriedCard from '../../src/native/compound/process/signoff/SignoffCarriedCard'
import SignoffDecisionList from '../../src/native/compound/process/signoff/SignoffDecisionList'
import SignoffDetails, {
  DroppedChangeGroups,
  OutsideScopeFiles,
} from '../../src/native/compound/process/signoff/SignoffDetails'
import { HOST_PROOF_SIGN_OFF_FILES } from '../scenes/hostProofFixtures'
import {
  SIGN_OFF_ACTIONS_FINDING,
  SIGN_OFF_ACTIONS_STATES,
  signOffActionsBaseRows,
  signOffActionsHolds,
} from '../scenes/signOffActionsFixtures'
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
} from '../scenes/signOffDetailsFixtures'
import type { NativeView } from './views'

const noop = () => {}

type CardState = { details: 'closed' | 'open'; named?: 'line' | 'form' }

function SignOffCard({ details, named }: CardState) {
  const { theme } = useNativeTheme()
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
      where={<Text>Partly proven · 0/1</Text>}
      onAskManager={noop}
    >
      <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
        0 of 1 feature proven · 1 accepted by you
      </Text>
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
            <View style={{ gap: 12 }}>
              <SignoffDecisionList
                projectId="thefactory-tools"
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
            </View>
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

function FeatureRow({ notProven }: { notProven: readonly string[] }) {
  const { theme, status } = useNativeTheme()
  const view = SIGN_OFF_DETAILS_FEATURE_ROW
  return (
    <View
      style={{
        gap: 6,
        padding: 14,
        borderWidth: 1,
        borderRadius: 12,
        borderColor: theme.border.subtle,
        backgroundColor: theme.surface.raised,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <IdChip kind="story">{view.label}</IdChip>
        <Text style={{ fontSize: 13.5, fontWeight: '600', color: theme.text.primary }}>
          {view.title}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        {view.proofChips.map((chip) => (
          <Pill key={chip.key} tone={chip.tone} label={`${chip.label} ${chip.mark}`} />
        ))}
        {view.criteriaLine ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.criteriaLine}</Text>
        ) : null}
      </View>
      {notProven.map((line) => (
        <Text key={line} style={{ fontSize: 12.5, color: status.review.softFg }}>
          {line}
        </Text>
      ))}
      <Pill tone="review" label={view.status.label} />
    </View>
  )
}

const STATES = [
  'details-closed',
  'details-open',
  'merged-another-way',
  'merged-another-way-open',
  'nothing-to-try',
  'build-to-try',
] as const
type StateId = (typeof STATES)[number]

function DetailsState({ which }: { which: StateId }) {
  if (which === 'nothing-to-try' || which === 'build-to-try') {
    const placed = which === 'nothing-to-try' ? SIGN_OFF_NOTHING_TO_TRY : SIGN_OFF_BUILD_TO_TRY
    return (
      <View style={{ gap: 14 }}>
        <FeatureRow notProven={placed.notProven.f1 ?? []} />
        {placed.carried ? <SignoffCarriedCard view={placed.carried} /> : null}
      </View>
    )
  }
  return (
    <SignOffCard
      details={which === 'details-open' ? 'open' : 'closed'}
      {...(which === 'merged-another-way' ? { named: 'line' as const } : {})}
      {...(which === 'merged-another-way-open' ? { named: 'form' as const } : {})}
    />
  )
}

/**
 * The sign-off card on a phone, decision first and the rest in Details:
 * `?state=details-closed`, `details-open`, `merged-another-way`,
 * `merged-another-way-open`, `nothing-to-try` and `build-to-try`.
 */
export const SIGN_OFF_DETAILS_VIEWS: NativeView[] = [
  {
    id: 'sign-off-details',
    title: 'Sign-off: decision first, the rest in Details',
    render: (address) => {
      const state = address.get('state')
      const which: StateId = STATES.find((s) => s === state) ?? 'details-closed'
      return (
        <ScrollView contentContainerStyle={{ padding: 16, width: 390, maxWidth: '100%' }}>
          <DetailsState which={which} />
        </ScrollView>
      )
    },
  },
]
