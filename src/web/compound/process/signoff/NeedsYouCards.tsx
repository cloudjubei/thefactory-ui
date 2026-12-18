import { useEffect, useRef, useState } from 'react'
import {
  HOST_PROOF_TEXT,
  NEEDS_YOU_DISCUSS_LABEL,
  NEEDS_YOU_FOCUS_LIT_MS,
  NEEDS_YOU_TRIAGE_LABEL,
  runNeedsYouChoosingCard,
  runNeedsYouProvingCard,
  useNeedsYouProof,
  useRunNeedsYouOffers,
  type HostProofDraft,
  type NeedsYouCardsView,
  type NeedsYouProofState,
  type RunNeedsYouActions,
} from '../../../../headless'
import { IconAttach, IconChat, IconCheck } from '../../../icons'
import Alert from '../../../primitives/Alert'
import EvidenceReferenceChip from '../../chips/EvidenceReferenceChip'
import Markdown from '../../Markdown'
import HostProofForm from './HostProofForm'
import NeedsYouOffers from './NeedsYouOffers'
import { REVIEW_TONE_SURFACE } from './tones'

export type NeedsYouCardsProps = {
  view: NeedsYouCardsView
  actions: RunNeedsYouActions
  /** Where proof starts — a form open, a card being filed — as a showcase state shows it. */
  proofState?: Partial<NeedsYouProofState>
  /** What an open proof form starts with, as a showcase state shows it. */
  proofDraft?: HostProofDraft
}

/**
 * The final report's "Needs you" items as cards: each open one offers Discuss
 * — the run's chat with the item quoted — Add proof — files or a test run from
 * the person's own machine, filed against it, shown covered at once — and ✓:
 * fine as it is, or keep for later one the agent deferred; a settled one
 * says how it was settled, one covered by proof with that proof. While any is open, one button hands them all to the
 * manager to weigh and propose a course for. An item asking where a new piece
 * goes offers its placements, and shows the one chosen being added at once. The
 * item a link opened the run on is brought into view and lit for a moment.
 */
export default function NeedsYouCards({
  view,
  actions,
  proofState,
  proofDraft,
}: NeedsYouCardsProps) {
  const cardEls = useRef(new Map<string, HTMLLIElement>())
  const [lit, setLit] = useState<string | undefined>()
  const offers = useRunNeedsYouOffers(actions.offers)
  const proof = useNeedsYouProof(actions.proof, proofState)
  const focus = actions.focus
  useEffect(() => {
    if (!focus) return
    const el = cardEls.current.get(focus.itemId)
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    setLit(focus.itemId)
    const timer = setTimeout(() => setLit(undefined), NEEDS_YOU_FOCUS_LIT_MS)
    return () => clearTimeout(timer)
  }, [focus])
  if (view.cards.length === 0) {
    return view.decision ? (
      <OpenDecisionLine decision={view.decision} />
    ) : (
      <span className="text-[13px] text-(--text-secondary)">Nothing is left for you.</span>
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
    <div className="flex flex-col gap-2">
      {view.decision ? <OpenDecisionLine decision={view.decision} /> : null}
      {onTriage ? (
        <button
          type="button"
          onClick={() => onTriage(view.cards)}
          className="inline-flex h-8 items-center gap-1.5 self-start rounded-md border-2 border-(--accent-primary) bg-(--surface-raised) px-3 text-[12.5px] font-medium text-(--text-primary) hover:bg-(--surface-hover)"
        >
          <IconChat className="size-3.5" />
          {NEEDS_YOU_TRIAGE_LABEL}
        </button>
      ) : null}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {cards.map((card) => (
          <li
            key={card.id}
            ref={(el) => {
              if (el) cardEls.current.set(card.id, el)
              else cardEls.current.delete(card.id)
            }}
            className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 transition-shadow ${
              card.open ? REVIEW_TONE_SURFACE.working : `${REVIEW_TONE_SURFACE.neutral} opacity-80`
            } ${lit === card.id ? 'ring-2 ring-(--accent-primary)' : ''}`}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-(--text-primary)">
                <Markdown text={card.title} inline />
              </span>
              {card.body ? (
                <span className="text-[12.5px] text-(--text-secondary)">
                  <Markdown text={card.body} inline />
                </span>
              ) : null}
              {card.outcome ? (
                <span className="text-[12px] font-semibold text-(--accent-primary)">
                  {card.outcome}
                </span>
              ) : null}
              {store && card.evidenceIds?.length ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11.5px] text-(--text-muted)">
                    {HOST_PROOF_TEXT.coveredBy}
                  </span>
                  {card.evidenceIds.map((evidenceId) => (
                    <EvidenceReferenceChip
                      key={evidenceId}
                      link={{ kind: 'evidence', projectId: store, evidenceId }}
                    />
                  ))}
                </div>
              ) : null}
              <NeedsYouOffers card={card} offers={offers} />
              {proof.errors[card.id] ? (
                <Alert variant="error">{proof.errors[card.id]}</Alert>
              ) : null}
              {actions.proof && card.open && proof.formFor === card.id ? (
                <HostProofForm
                  {...(actions.proof.features ? { features: actions.proof.features } : {})}
                  submitLabel={HOST_PROOF_TEXT.submitAndSettle}
                  onSubmit={(draft) => proof.file(card, draft)}
                  onCancel={proof.close}
                  {...(proofDraft ? { initial: proofDraft } : {})}
                />
              ) : null}
            </div>
            {card.open ? (
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => actions.onDiscuss(card)}
                  className="inline-flex h-7.5 items-center gap-1.5 rounded-md border border-(--accent-primary) bg-(--surface-raised) px-2.5 text-[12.5px] text-(--accent-primary) hover:bg-(--surface-hover)"
                >
                  <IconChat className="size-3.5" />
                  {NEEDS_YOU_DISCUSS_LABEL}
                </button>
                {actions.proof ? (
                  <button
                    type="button"
                    aria-expanded={proof.formFor === card.id}
                    onClick={() =>
                      proof.formFor === card.id ? proof.close() : proof.open(card.id)
                    }
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-md border border-(--border-default) bg-(--surface-raised) px-2.5 text-[12.5px] text-(--text-secondary) hover:bg-(--surface-hover)"
                  >
                    <IconAttach className="size-3.5" />
                    {HOST_PROOF_TEXT.open}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => actions.onResolve(card)}
                  aria-label={card.resolve.label}
                  title={card.resolve.label}
                  className="inline-flex size-7.5 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover)"
                >
                  <IconCheck className="size-3.5" />
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The decision the parked run waits on the person for, leading the "Needs you" section. */
export function OpenDecisionLine({ decision }: { decision: string }) {
  return (
    <div className="text-[13px] font-medium text-(--text-primary)">
      <Markdown text={decision} inline />
    </div>
  )
}
