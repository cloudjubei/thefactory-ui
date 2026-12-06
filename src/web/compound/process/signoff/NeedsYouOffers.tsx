import { useState } from 'react'

import {
  NEEDS_YOU_OFFERS_COPY,
  runNeedsYouOffersView,
  type NeedsYouCard,
  type RunNeedsYouOffers,
} from '../../../../headless'
import { Button } from '../../../primitives/Button'
import { PickTag, PickUpFrontHeading, PickUpFrontLead, PickUpFrontOthers } from '../PickUpFront'

export type NeedsYouOffersProps = {
  card: NeedsYouCard
  offers: RunNeedsYouOffers
}

/**
 * Where a new piece an open item asks about goes, laid out pick-up-front: the
 * placement in front shown whole — the recommended one first — with the feature
 * choosing it adds; the others one click away under "Or:", each put in front
 * when clicked. Nothing when the item offers no placements.
 */
export default function NeedsYouOffers({ card, offers }: NeedsYouOffersProps) {
  const [selected, setSelected] = useState(0)
  const view = card.open
    ? runNeedsYouOffersView(offers.offersOf(card.id), selected, offers.choices[card.id])
    : undefined
  if (!view) return null
  const lead = view.lead
  return (
    <div className="mt-2 flex flex-col gap-2.5">
      <PickUpFrontHeading>{NEEDS_YOU_OFFERS_COPY.heading}</PickUpFrontHeading>
      <PickUpFrontLead
        label={lead.label}
        tag={lead.recommended ? <PickTag>{NEEDS_YOU_OFFERS_COPY.recommended}</PickTag> : undefined}
      >
        <span className="text-[12.5px] leading-snug text-(--text-secondary)">{lead.adds}</span>
        {lead.description ? (
          <span className="text-[12.5px] leading-snug text-(--text-muted)">{lead.description}</span>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => offers.choose(card.id, lead.index, lead.title)}
          >
            {NEEDS_YOU_OFFERS_COPY.choose}
          </Button>
        </div>
      </PickUpFrontLead>
      {view.others.length > 0 ? (
        <PickUpFrontOthers>
          {view.others.map((offer) => (
            <Button
              key={offer.index}
              size="sm"
              variant="secondary"
              title={offer.adds}
              onClick={() => setSelected(offer.index)}
            >
              {offer.label}
            </Button>
          ))}
        </PickUpFrontOthers>
      ) : null}
      {view.error ? (
        <span role="alert" className="text-[12px] text-(--status-stuck-soft-fg)">
          {view.error}
        </span>
      ) : null}
    </div>
  )
}
