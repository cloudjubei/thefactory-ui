import { useState, type ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import {
  groupRunStartedWords,
  groupStoryTicketChips,
  groupTicketsView,
  ticketMoveFields,
  withPickedTicket,
  withReferencePicked,
  type GroupTicketsState,
  type TicketLaunchMove,
} from 'thefactory-ui/headless'
import GroupStoryPage from '../../src/native/compound/groupStories/GroupStoryPage'
import GroupTicketsList from '../../src/native/compound/groupStories/GroupTicketsList'
import TicketMoveFields from '../../src/native/compound/chat/TicketMoveFields'
import Alert from '../../src/native/primitives/Alert'
import { TWO_IN_UI } from '../scenes/groupStoryFixtures'
import { ticketsState, type TicketsStateOver } from '../scenes/groupTicketsFixtures'
import type { NativeView } from './views'

const noop = () => {}
const asyncNoop = async () => {}

function Phone({ children }: { children: ReactNode }) {
  return <View style={{ width: 390, maxWidth: '100%', height: 844 }}>{children}</View>
}

const TWO_PICKED: TicketsStateOver = { picked: ['OSC-418', 'OSC-430'] }

const TOGETHER: Record<string, TicketsStateOver> = {
  pickable: {},
  one: { picked: ['OSC-418'] },
  picked: TWO_PICKED,
  references: { ...TWO_PICKED, references: 'OSC-287, goal' },
  starting: {
    ...TWO_PICKED,
    references: 'OSC-287',
    starting: { key: 'OSC-418', action: 'plan', alsoKeys: ['OSC-430'] },
  },
  refused: {
    ...TWO_PICKED,
    references: 'OSC-287',
    startError: 'OSC-430 is already linked to a group story.',
  },
}

/** The Tickets tab with tickets picked to take together, kept as the store keeps them. */
function TogetherTab({ start }: { start: TicketsStateOver }) {
  const [held, setHeld] = useState<GroupTicketsState>(() => ticketsState(start))
  return (
    <ScrollView>
      <GroupTicketsList
        view={groupTicketsView(held)}
        query=""
        onQueryChange={noop}
        onDiscuss={noop}
        onPlan={noop}
        onOpen={noop}
        onPickTab={noop}
        onOpenStory={noop}
        onOpenSettings={noop}
        onRetry={noop}
        onLoadMore={noop}
        together={{
          onTogglePick: (key) =>
            setHeld((was) => ({ ...was, picked: withPickedTicket(was.picked, key) })),
          onTakeTogether: () =>
            setHeld((was) => {
              const [key, ...alsoKeys] = was.picked
              return key
                ? { ...was, startError: null, starting: { key, action: 'plan', alsoKeys } }
                : was
            }),
          onClearPicks: () => setHeld((was) => ({ ...was, picked: [], references: '' })),
          onReferencesChange: (references) => setHeld((was) => ({ ...was, references })),
          onPickReference: (key) =>
            setHeld((was) => ({ ...was, references: withReferencePicked(was.references, key) })),
        }}
      />
    </ScrollView>
  )
}

const AZURE = 'https://dev.azure.com/acme/Widgets/_workitems/edit'
const ANDROID: TicketLaunchMove = {
  ticketKey: '4638',
  ticketTitle: 'V1 : Actions Widget (Android)',
  ticketUrl: `${AZURE}/4638`,
  ticketStatus: 'New',
  change: '4638 → Active',
  transitionId: 'Active',
  toStatus: 'Active',
}
const IOS: TicketLaunchMove = {
  ...ANDROID,
  ticketKey: '4639',
  ticketTitle: 'V1 : Actions Widget (iOS)',
  ticketUrl: `${AZURE}/4639`,
  change: '4639 → Active',
}

function LaunchMoves() {
  const [unticked, setUnticked] = useState<Record<string, boolean>>({ '4639': true })
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 12 }}>
      <TicketMoveFields
        fields={ticketMoveFields([ANDROID, IOS])}
        unticked={unticked}
        onToggle={(key, ticked) => setUnticked((was) => ({ ...was, [key]: !ticked }))}
      />
    </View>
  )
}

const FAILED = '4639 was not moved: that move is no longer open to it. The run carries on.'

function StartedOneNotMoved() {
  const words = groupRunStartedWords({
    message: `Started “V1 : Actions Widget” across 2 projects. 4638 moved to Active. ${FAILED}`,
    ticketMoves: [
      { ticketKey: '4638', moved: true, toStatus: 'Active', message: '4638 moved to Active.' },
      { ticketKey: '4639', moved: false, message: FAILED },
    ],
  })
  return (
    <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 8 }}>
      <Text style={{ fontSize: 13 }}>{words.message}</Text>
      {words.notMoved?.map((line) => (
        <Alert key={line} variant="info">
          {line}
        </Alert>
      ))}
    </View>
  )
}

const TWO_TICKET_STORY = {
  ...TWO_IN_UI,
  title: 'V1 : Actions Widget',
  externalIds: ['4638', '4639'].map((id) => ({
    provider: 'azure-devops',
    externalId: `acme/${id}`,
    url: `${AZURE}/${id}`,
  })),
}

/**
 * Taking tickets together on a phone. `?view=take-together&state=` pickable,
 * one, picked, references, starting or refused; `?view=ticket-launch-moves&state=`
 * two-tickets or started-one-not-moved; `?view=group-story-two-tickets`.
 */
export const TAKE_TOGETHER_VIEWS: NativeView[] = [
  {
    id: 'take-together',
    title: 'Tickets tab — take together',
    render: (address) => {
      const id = address.get('state') ?? 'picked'
      return <TogetherTab key={id} start={TOGETHER[id] ?? TWO_PICKED} />
    },
  },
  {
    id: 'ticket-launch-moves',
    title: 'Launch moves — two tickets',
    render: (address) =>
      address.get('state') === 'started-one-not-moved' ? <StartedOneNotMoved /> : <LaunchMoves />,
  },
  {
    id: 'group-story-two-tickets',
    title: 'Group story — two tickets',
    render: () => (
      <Phone>
        <GroupStoryPage
          story={TWO_TICKET_STORY}
          tickets={groupStoryTicketChips(TWO_TICKET_STORY, { '4638': 'New', '4639': 'Active' })}
          onRun={noop}
          onOpenRun={noop}
          onOpenLegRun={noop}
          onEdit={noop}
          onDelete={asyncNoop}
          onOpenPartStory={noop}
          onOpenChat={noop}
        />
      </Phone>
    ),
  },
]
