import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import {
  HOST_PROOF_TEXT,
  NEEDS_YOU_DISCUSS_LABEL,
  NEEDS_YOU_FOCUS_LIT_MS,
  NEEDS_YOU_TRIAGE_LABEL,
  runNeedsYouChoosingCard,
  runNeedsYouProvingCard,
  runNeedsYouView,
  useNeedsYouProof,
  useRunNeedsYou,
  useRunNeedsYouOffers,
  type HostProofDraft,
  type NeedsYouCardsView,
  type NeedsYouProofState,
  type NeedsYouSectionView,
  type RunNeedsYouActions,
} from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { IconAttach, IconChat, IconCheck } from '../../../icons'
import { nativeRadii } from '../../../../tokens/native'
import Alert from '../../../primitives/Alert'
import EvidenceReferenceChip from '../../chips/EvidenceReferenceChip'
import Markdown from '../../Markdown'
import HostProofForm from './HostProofForm'
import NeedsYouOffers from './NeedsYouOffers'
import SignoffSection from './SignoffSection'

export type NeedsYouSectionProps = {
  section: NeedsYouSectionView
  /** Where proof starts — a form open, a card being filed — as a showcase state shows it. */
  proofState?: Partial<NeedsYouProofState>
  /** What an open proof form starts with, as a showcase state shows it. */
  proofDraft?: HostProofDraft
}

/**
 * Native peer of web's `NeedsYouSection`: at a run's sign-off the report's
 * "Needs you" items are cards to discuss or settle — or all handed to the
 * manager at once — with how many decisions are left; anywhere else, the
 * report's plain list. While the run waits on the person, the decision it
 * waits for leads.
 */
export default function NeedsYouSection({ section, proofState, proofDraft }: NeedsYouSectionProps) {
  const { theme } = useNativeTheme()
  const actions = useRunNeedsYou()
  const body = { fontSize: 13, color: theme.text.secondary } as const
  if (actions) {
    const view = runNeedsYouView(
      section.body,
      actions.resolutions,
      actions.projectId,
      section.decision,
    )
    return (
      <SignoffSection
        title={section.title}
        summary={view.summary}
        defaultOpen={section.open}
        attention={view.attention}
      >
        <NeedsYouCards
          view={view}
          actions={actions}
          proofState={proofState}
          proofDraft={proofDraft}
        />
      </SignoffSection>
    )
  }
  return (
    <SignoffSection
      title={section.title}
      summary={section.summary}
      defaultOpen={section.open}
      attention={section.attention}
    >
      {section.decision ? <OpenDecisionLine decision={section.decision} /> : null}
      {section.body.length > 0 ? (
        <View style={{ gap: 6 }}>
          {section.body.map((d) => (
            <View key={d} style={{ flexDirection: 'row', gap: 6 }}>
              <Text style={body}>•</Text>
              <View style={{ flex: 1 }}>
                <Markdown text={d} inline textStyle={body} />
              </View>
            </View>
          ))}
        </View>
      ) : section.decision ? null : (
        <Text style={body}>Nothing is left for you.</Text>
      )}
    </SignoffSection>
  )
}

function NeedsYouCards({
  view,
  actions,
  proofState,
  proofDraft,
}: {
  view: NeedsYouCardsView
  actions: RunNeedsYouActions
  proofState: Partial<NeedsYouProofState> | undefined
  proofDraft: HostProofDraft | undefined
}) {
  const { theme, status } = useNativeTheme()
  const [lit, setLit] = useState<string | undefined>()
  const offers = useRunNeedsYouOffers(actions.offers)
  const proof = useNeedsYouProof(actions.proof, proofState)
  const focus = actions.focus
  useEffect(() => {
    if (!focus) return
    setLit(focus.itemId)
    const timer = setTimeout(() => setLit(undefined), NEEDS_YOU_FOCUS_LIT_MS)
    return () => clearTimeout(timer)
  }, [focus])
  if (view.cards.length === 0) {
    return view.decision ? (
      <OpenDecisionLine decision={view.decision} />
    ) : (
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>Nothing is left for you.</Text>
    )
  }
  const onTriage = view.openCount > 0 ? actions.onTriage : undefined
  const cards = view.cards.map((card) =>
    runNeedsYouProvingCard(
      runNeedsYouChoosingCard(card, offers.choices[card.id]),
      proof.proving[card.id],
    ),
  )
  const store = actions.evidenceStore
  return (
    <View style={{ gap: 8 }}>
      {view.decision ? <OpenDecisionLine decision={view.decision} /> : null}
      {onTriage ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onTriage(view.cards)}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: 6,
            minHeight: 36,
            paddingHorizontal: 12,
            borderRadius: nativeRadii[2],
            borderWidth: 2,
            borderColor: theme.accent.primary,
            backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
          })}
        >
          <IconChat size={14} color={theme.accent.primary} />
          <Text style={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}>
            {NEEDS_YOU_TRIAGE_LABEL}
          </Text>
        </Pressable>
      ) : null}
      {cards.map((card) => (
        <View
          key={card.id}
          style={{
            gap: 8,
            padding: 10,
            borderRadius: nativeRadii[3],
            borderWidth: lit === card.id ? 2 : 1,
            borderColor:
              lit === card.id
                ? theme.accent.primary
                : card.open
                  ? status.working.softBorder
                  : theme.border.subtle,
            backgroundColor: card.open ? status.working.softBg : theme.surface.base,
            opacity: card.open ? 1 : 0.8,
          }}
        >
          <View style={{ gap: 2 }}>
            <Markdown
              text={card.title}
              inline
              textStyle={{ fontSize: 13, fontWeight: '600', color: theme.text.primary }}
            />
            {card.body ? (
              <Markdown
                text={card.body}
                inline
                textStyle={{ fontSize: 12.5, color: theme.text.secondary }}
              />
            ) : null}
            {card.outcome ? (
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accent.primary }}>
                {card.outcome}
              </Text>
            ) : null}
          </View>
          {store && card.evidenceIds?.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontSize: 11.5, color: theme.text.muted }}>
                {HOST_PROOF_TEXT.coveredBy}
              </Text>
              {card.evidenceIds.map((evidenceId) => (
                <EvidenceReferenceChip
                  key={evidenceId}
                  link={{ kind: 'evidence', projectId: store, evidenceId }}
                />
              ))}
            </View>
          ) : null}
          <NeedsYouOffers card={card} offers={offers} />
          {proof.errors[card.id] ? <Alert variant="error">{proof.errors[card.id]}</Alert> : null}
          {actions.proof && card.open && proof.formFor === card.id ? (
            <HostProofForm
              {...(actions.proof.features ? { features: actions.proof.features } : {})}
              {...(actions.proof.pickFiles ? { pickFiles: actions.proof.pickFiles } : {})}
              submitLabel={HOST_PROOF_TEXT.submitAndSettle}
              onSubmit={(draft) => proof.file(card, draft)}
              onCancel={proof.close}
              {...(proofDraft ? { initial: proofDraft } : {})}
            />
          ) : null}
          {card.open ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                onPress={() => actions.onDiscuss(card)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  height: 32,
                  paddingHorizontal: 10,
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: theme.accent.primary,
                  backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
                })}
              >
                <IconChat size={14} color={theme.accent.primary} />
                <Text style={{ fontSize: 13, color: theme.accent.primary }}>
                  {NEEDS_YOU_DISCUSS_LABEL}
                </Text>
              </Pressable>
              {actions.proof ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: proof.formFor === card.id }}
                  onPress={() => (proof.formFor === card.id ? proof.close() : proof.open(card.id))}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    height: 32,
                    paddingHorizontal: 10,
                    borderRadius: nativeRadii[2],
                    borderWidth: 1,
                    borderColor: theme.border.default,
                    backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
                  })}
                >
                  <IconAttach size={14} color={theme.text.secondary} />
                  <Text style={{ fontSize: 13, color: theme.text.secondary }}>
                    {HOST_PROOF_TEXT.open}
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={card.resolve.label}
                onPress={() => actions.onResolve(card)}
                style={({ pressed }) => ({
                  width: 32,
                  height: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: nativeRadii[2],
                  borderWidth: 1,
                  borderColor: theme.border.default,
                  backgroundColor: pressed ? theme.surface.muted : theme.surface.raised,
                })}
              >
                <IconCheck size={14} color={theme.text.secondary} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  )
}

/** The decision the parked run waits on the person for, leading the "Needs you" section. */
function OpenDecisionLine({ decision }: { decision: string }) {
  const { theme } = useNativeTheme()
  return (
    <Markdown
      text={decision}
      inline
      textStyle={{ fontSize: 13, fontWeight: '500', color: theme.text.primary }}
    />
  )
}
