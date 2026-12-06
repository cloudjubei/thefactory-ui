import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  NEEDS_YOU_OFFERS_COPY,
  runNeedsYouOffersView,
  type NeedsYouCard,
  type RunNeedsYouOffers,
} from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import { Button } from '../../../primitives/Button'
import { PickTag, PickUpFrontHeading, PickUpFrontLead, PickUpFrontOthers } from '../PickUpFront'

export type NeedsYouOffersProps = {
  card: NeedsYouCard
  offers: RunNeedsYouOffers
}

/**
 * Native peer of
 * [web's `NeedsYouOffers`](../../../../web/compound/process/signoff/NeedsYouOffers.tsx).
 * Where a new piece an open item asks about goes, laid out pick-up-front: the
 * placement in front shown whole — the recommended one first — with the feature
 * choosing it adds; the others one tap away under "Or:", each put in front when
 * tapped. Nothing when the item offers no placements.
 */
export default function NeedsYouOffers({ card, offers }: NeedsYouOffersProps) {
  const { theme, status } = useNativeTheme()
  const [selected, setSelected] = useState(0)
  const view = card.open
    ? runNeedsYouOffersView(offers.offersOf(card.id), selected, offers.choices[card.id])
    : undefined
  if (!view) return null
  const lead = view.lead
  const line = { fontSize: 12.5, lineHeight: 17 } as const
  return (
    <View style={{ gap: 10 }}>
      <PickUpFrontHeading>{NEEDS_YOU_OFFERS_COPY.heading}</PickUpFrontHeading>
      <PickUpFrontLead
        label={lead.label}
        tag={lead.recommended ? <PickTag>{NEEDS_YOU_OFFERS_COPY.recommended}</PickTag> : undefined}
      >
        <Text style={{ ...line, color: theme.text.secondary }}>{lead.adds}</Text>
        {lead.description ? (
          <Text style={{ ...line, color: theme.text.muted }}>{lead.description}</Text>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Button
            size="sm"
            variant="primary"
            onPress={() => offers.choose(card.id, lead.index, lead.title)}
          >
            {NEEDS_YOU_OFFERS_COPY.choose}
          </Button>
        </View>
      </PickUpFrontLead>
      {view.others.length > 0 ? (
        <PickUpFrontOthers>
          {view.others.map((offer) => (
            <Button
              key={offer.index}
              size="sm"
              variant="secondary"
              accessibilityHint={offer.adds}
              onPress={() => setSelected(offer.index)}
            >
              {offer.label}
            </Button>
          ))}
        </PickUpFrontOthers>
      ) : null}
      {view.error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {view.error}
        </Text>
      ) : null}
    </View>
  )
}
