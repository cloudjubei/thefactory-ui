import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import {
  ticketUpdateCard,
  ticketUpdateDraftCard,
  type TicketUpdateState,
} from 'thefactory-ui/headless'
import TicketUpdateCard, {
  TicketUpdateDraftCard,
} from '../../src/native/compound/process/TicketUpdateCard'
import {
  TICKET_UPDATE_DRAFT_STATES,
  TICKET_UPDATE_STATES,
  type TicketUpdateDraftStateId,
  type TicketUpdateStateId,
} from '../scenes/ticketUpdateFixtures'
import type { NativeView } from './views'

function Card({ id }: { id: TicketUpdateStateId }) {
  const [held, setHeld] = useState<TicketUpdateState>(TICKET_UPDATE_STATES[id])
  const view = ticketUpdateCard(held)
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        {view ? (
          <TicketUpdateCard
            view={view}
            onPost={() => setHeld((was) => ({ ...was, posting: true, error: null }))}
            onRetryMove={() => setHeld((was) => ({ ...was, retryingMove: true, moveError: null }))}
          />
        ) : null}
      </View>
    </ScrollView>
  )
}

function DraftCard({ id }: { id: TicketUpdateDraftStateId }) {
  const [held, setHeld] = useState<TicketUpdateState>(TICKET_UPDATE_DRAFT_STATES[id])
  const view = ticketUpdateDraftCard(held)
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
        {view ? (
          <TicketUpdateDraftCard
            view={view}
            onChange={(draft) => setHeld((was) => ({ ...was, draft }))}
            onPost={() => setHeld((was) => ({ ...was, posting: true, error: null }))}
            onRetryMove={() => setHeld((was) => ({ ...was, retryingMove: true, moveError: null }))}
          />
        ) : null}
      </View>
    </ScrollView>
  )
}

/**
 * Post the ticket update on a phone, at `?view=ticket-update&state=` one of the
 * web scene's: ready, blocked, no-channel, not-written, thread, attached, not-filed, posting, posted,
 * posted-with-files, refused, ticket-moves, ticket-not-moved, tickets-move, moved-in-review,
 * moves-per-ticket, moves-per-ticket-retrying, move-refused, move-retrying or move-retry-refused.
 */
export const TICKET_UPDATE_VIEWS: NativeView[] = [
  {
    id: 'ticket-update',
    title: 'Post the ticket update',
    render: (address) => {
      const asked = address.get('state') ?? 'ready'
      const id = (asked in TICKET_UPDATE_STATES ? asked : 'ready') as TicketUpdateStateId
      return <Card key={id} id={id} />
    },
  },
  {
    id: 'ticket-update-draft',
    title: 'Write the ticket update early',
    render: (address) => {
      const asked = address.get('state') ?? 'drafted'
      const id = (
        asked in TICKET_UPDATE_DRAFT_STATES ? asked : 'drafted'
      ) as TicketUpdateDraftStateId
      return <DraftCard key={id} id={id} />
    },
  },
]
