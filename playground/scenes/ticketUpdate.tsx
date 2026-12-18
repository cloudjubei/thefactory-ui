import { useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import {
  ApiProvider,
  AuthProvider,
  SIGN_OFF_FILE_TEXT,
  groupSignOffFilePlaces,
  ticketUpdateCard,
  ticketUpdateDraftCard,
  type TicketUpdateState,
  type UseSignOffFiles,
} from 'thefactory-ui/headless'
import { SignOffFileAdd, TicketUpdateCard, TicketUpdateDraftCard } from 'thefactory-ui/web'
import type { Scene, SceneState } from '../showcase/types'
import {
  TICKET_UPDATE_DRAFT_STATES,
  TICKET_UPDATE_DRAFT_STATE_TEXT,
  TICKET_UPDATE_STATES,
  TICKET_UPDATE_STATE_TEXT,
  type TicketUpdateDraftStateId,
  type TicketUpdateStateId,
} from './ticketUpdateFixtures'

const noop = () => {}

/** Cards that look up their files' evidence need an API, which here is offline. */
function Offline({ children }: { children: ReactNode }) {
  return (
    <AuthProvider storage={{ read: () => null, write: noop }}>
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="web">
        {children}
      </ApiProvider>
    </AuthProvider>
  )
}

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>

/** The card in one state; confirming a post shows it going at once, as the store does. */
export function TicketUpdateDemo({
  id,
  confirming = false,
}: {
  id: TicketUpdateStateId
  confirming?: boolean
}) {
  const [held, setHeld] = useState<TicketUpdateState>(TICKET_UPDATE_STATES[id])
  const view = ticketUpdateCard(held)
  if (!view) return null
  return (
    <Offline>
      <TicketUpdateCard
        view={view}
        initialConfirming={confirming}
        onPost={() => setHeld((was) => ({ ...was, posting: true, error: null }))}
        onRetryMove={() => setHeld((was) => ({ ...was, retryingMove: true, moveError: null }))}
      />
    </Offline>
  )
}

/** The draft card in one state; typing and posting behave as the store does. */
export function TicketUpdateDraftDemo({
  id,
  confirming = false,
}: {
  id: TicketUpdateDraftStateId
  confirming?: boolean
}) {
  const [held, setHeld] = useState<TicketUpdateState>(TICKET_UPDATE_DRAFT_STATES[id])
  const view = ticketUpdateDraftCard(held)
  if (!view) return null
  return (
    <MemoryRouter>
      <TicketUpdateDraftCard
        view={view}
        initialConfirming={confirming}
        onChange={(draft) => setHeld((was) => ({ ...was, draft }))}
        onPost={() => setHeld((was) => ({ ...was, posting: true, error: null }))}
        onRetryMove={() => setHeld((was) => ({ ...was, retryingMove: true, moveError: null }))}
      />
    </MemoryRouter>
  )
}

const draftStates: SceneState[] = [
  ...(Object.keys(TICKET_UPDATE_DRAFT_STATE_TEXT) as TicketUpdateDraftStateId[]).map((id) => ({
    id,
    ...TICKET_UPDATE_DRAFT_STATE_TEXT[id],
    render: () => page(<TicketUpdateDraftDemo id={id} />),
  })),
  {
    id: 'confirm',
    title: 'The confirm',
    description: 'Post to #shop-team? It goes out as the person, word for word.',
    overlay: true,
    render: () => page(<TicketUpdateDraftDemo id="edited" confirming />),
  },
  {
    id: 'drafted-phone',
    title: 'Drafted from the template, on a phone',
    render: () => phone(<TicketUpdateDraftDemo id="drafted" />),
  },
]

const states: SceneState[] = [
  ...(Object.keys(TICKET_UPDATE_STATE_TEXT) as TicketUpdateStateId[]).map((id) => ({
    id,
    ...TICKET_UPDATE_STATE_TEXT[id],
    render: () => page(<TicketUpdateDemo id={id} />),
  })),
  {
    id: 'confirm',
    title: 'The confirm',
    description: 'Post to #shop-team? It goes out as the person, word for word.',
    overlay: true,
    render: () => page(<TicketUpdateDemo id="ready" confirming />),
  },
  {
    id: 'ready-phone',
    title: 'Ready to post, on a phone',
    description: 'The small-screen width: the mobile app’s native card follows this.',
    render: () => phone(<TicketUpdateDemo id="ready" />),
  },
  {
    id: 'attached-confirm',
    title: 'The confirm, with a file attached',
    description: 'The confirm names the files that go with the post.',
    overlay: true,
    render: () => page(<TicketUpdateDemo id="attached" confirming />),
  },
  {
    id: 'attached-phone',
    title: 'With a file attached, on a phone',
    render: () => phone(<TicketUpdateDemo id="attached" />),
  },
  {
    id: 'posted-phone',
    title: 'Posted, on a phone',
    render: () => phone(<TicketUpdateDemo id="posted" />),
  },
  {
    id: 'move-refused-phone',
    title: 'Posted, the ticket did not move, on a phone',
    description: 'The refusal wraps under the post line and Try again stays beside it.',
    render: () => phone(<TicketUpdateDemo id="move-refused" />),
  },
]

const fileState = (over: Partial<UseSignOffFiles> = {}): UseSignOffFiles => ({
  adding: null,
  error: null,
  added: [],
  add: async () => undefined,
  ...over,
})

const RUN_PLACE = [
  { key: 'run', label: SIGN_OFF_FILE_TEXT.add, target: { kind: 'run' as const, runId: 'r1' } },
]

const ADDED = {
  evidenceId: 'ev-email',
  projectId: 'shop-api',
  name: 'email-render.png',
  kind: 'screenshot',
  mediaType: 'image/png',
  downloadPath: '/projects/shop-api/review-evidence/ev-email/content?download=true',
}

const fileStates: SceneState[] = [
  {
    id: 'run',
    title: 'On a run’s sign-off',
    description:
      'One button above the ticket update: a screenshot, an email render or any file of the person’s own, filed as theirs under the run.',
    render: () => page(<SignOffFileAdd places={RUN_PLACE} files={fileState()} />),
  },
  {
    id: 'group',
    title: 'On a group’s sign-off',
    description: 'One button per repo with a run, naming the repo the file goes to.',
    render: () =>
      page(
        <SignOffFileAdd
          places={groupSignOffFilePlaces('g1', [
            { legId: 'api', name: 'shop-api', runId: 'r1' },
            { legId: 'web', name: 'shop-web', runId: 'r2' },
          ])}
          files={fileState()}
        />,
      ),
  },
  {
    id: 'adding',
    title: 'On its way',
    description: 'Said at once by name; the buttons wait until it is in.',
    render: () =>
      page(<SignOffFileAdd places={RUN_PLACE} files={fileState({ adding: 'email-render.png' })} />),
  },
  {
    id: 'added',
    title: 'Added',
    description: 'How to send it with the update: name it in the text in backticks.',
    render: () => page(<SignOffFileAdd places={RUN_PLACE} files={fileState({ added: [ADDED] })} />),
  },
  {
    id: 'refused',
    title: 'Not added',
    description: 'The backend’s reason, and the buttons back.',
    render: () =>
      page(
        <SignOffFileAdd
          places={RUN_PLACE}
          files={fileState({ error: 'The file is larger than the 200 MB limit.' })}
        />,
      ),
  },
]

export const TICKET_UPDATE_SCENES: Scene[] = [
  {
    id: 'ticket-update',
    title: 'Post the ticket update',
    component: 'TicketUpdateCard',
    group: 'Process',
    description:
      'On a run’s or a group run’s sign-off, once every repo of the ticket is at its sign-off with its pull request open: the shared post word for word, the Slack channel it goes to, what holds it back, a confirm, and where it went. It posts as the person, once, with each file its text names in backticks attached from what was filed for the ticket. Never shown for one repo early.',
    states,
  },
  {
    id: 'ticket-update-draft',
    title: 'Write the ticket update early',
    component: 'TicketUpdateDraftCard',
    group: 'Process',
    description:
      'On a group run’s page while it still goes, before its sign-off: the post to edit, started from the written one or the group’s template filled with what is known so far, the template to open, the channel, a confirm, and where it went. The person’s own words go, once; the sign-off then shows it posted.',
    states: draftStates,
  },
  {
    id: 'sign-off-file-add',
    title: 'Add a file at sign-off',
    component: 'SignOffFileAdd',
    group: 'Process',
    description:
      'A person adds their own file at a run’s or a group’s sign-off. It is filed under the run being signed off, marked as the person’s, so the sign-off lists it and the ticket update attaches it once its text names it in backticks.',
    states: fileStates,
  },
]
