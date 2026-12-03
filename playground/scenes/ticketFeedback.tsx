import { useState, type ReactNode } from 'react'
import { ticketFeedbackCard, type TicketFeedbackState } from 'thefactory-ui/headless'
import { TicketFeedbackCard } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  TICKET_FEEDBACK_ASKING,
  TICKET_FEEDBACK_LEGS,
  TICKET_FEEDBACK_NOW,
  TICKET_FEEDBACK_STATES,
  TICKET_FEEDBACK_STATE_TEXT,
  type TicketFeedbackStateId,
} from './ticketFeedbackFixtures'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

/** The card in one state; sending an ask shows it sent at once, as the store does. */
export function TicketFeedbackDemo({ id }: { id: TicketFeedbackStateId }) {
  const [held, setHeld] = useState<TicketFeedbackState>(TICKET_FEEDBACK_STATES[id])
  const view = ticketFeedbackCard(held, TICKET_FEEDBACK_LEGS, TICKET_FEEDBACK_NOW)
  if (!view) return null
  const asking = TICKET_FEEDBACK_ASKING[id]
  return (
    <TicketFeedbackCard
      view={view}
      {...(asking ? { initialAsking: asking } : {})}
      onAskForChanges={(itemId) =>
        setHeld((was) => ({ ...was, asks: { ...was.asks, [itemId]: { status: 'sent' } } }))
      }
    />
  )
}

const states: SceneState[] = [
  ...(Object.keys(TICKET_FEEDBACK_STATE_TEXT) as TicketFeedbackStateId[]).map((id) => ({
    id,
    ...TICKET_FEEDBACK_STATE_TEXT[id],
    render: () => page(<TicketFeedbackDemo id={id} />),
  })),
  {
    id: 'mixed-phone',
    title: 'Slack and GitHub, on a phone',
    description: 'The small-screen width: the mobile app’s native card follows this.',
    render: () => phone(<TicketFeedbackDemo id="mixed" />),
  },
  {
    id: 'sent-back-phone',
    title: 'Sent back, on a phone',
    render: () => phone(<TicketFeedbackDemo id="sent-back" />),
  },
]

export const TICKET_FEEDBACK_SCENES: Scene[] = [
  {
    id: 'ticket-feedback',
    title: 'Ticket update feedback',
    component: 'TicketFeedbackCard',
    group: 'Process',
    description:
      'On a group run’s sign-off, under the ticket update once it is posted: replies in its Slack thread and comments on the pull requests, oldest first. Ask for changes sends one repo back with that feedback quoted and an optional note; a Slack reply names no repo, so the person picks one when the group has more than one. Sent back shows at once.',
    states,
  },
]
