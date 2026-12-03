import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { ticketFeedbackCard, type TicketFeedbackState } from 'thefactory-ui/headless'
import TicketFeedbackCard from '../../src/native/compound/process/TicketFeedbackCard'
import {
  TICKET_FEEDBACK_ASKING,
  TICKET_FEEDBACK_LEGS,
  TICKET_FEEDBACK_NOW,
  TICKET_FEEDBACK_STATES,
  type TicketFeedbackStateId,
} from '../scenes/ticketFeedbackFixtures'
import type { NativeView } from './views'

function Card({ id }: { id: TicketFeedbackStateId }) {
  const [held, setHeld] = useState<TicketFeedbackState>(TICKET_FEEDBACK_STATES[id])
  const view = ticketFeedbackCard(held, TICKET_FEEDBACK_LEGS, TICKET_FEEDBACK_NOW)
  const asking = TICKET_FEEDBACK_ASKING[id]
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        {view ? (
          <TicketFeedbackCard
            view={view}
            {...(asking ? { initialAsking: asking } : {})}
            onAskForChanges={(itemId) =>
              setHeld((was) => ({ ...was, asks: { ...was.asks, [itemId]: { status: 'sent' } } }))
            }
          />
        ) : null}
      </View>
    </ScrollView>
  )
}

/**
 * Ticket update feedback on a phone, at `?view=ticket-feedback&state=` one of
 * the web scene's: empty, slack-only, mixed, asking, sent-back or refused.
 */
export const TICKET_FEEDBACK_VIEWS: NativeView[] = [
  {
    id: 'ticket-feedback',
    title: 'Ticket update feedback',
    render: (address) => {
      const asked = address.get('state') ?? 'mixed'
      const id = (asked in TICKET_FEEDBACK_STATES ? asked : 'mixed') as TicketFeedbackStateId
      return <Card key={id} id={id} />
    },
  },
]
