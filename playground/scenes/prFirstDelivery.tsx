import { useState, type ReactNode } from 'react'
import {
  PROCESS_CLEANUP_COPY,
  processCleanupHeadline,
  type DeliveryFormDraft,
  type ProcessPublishEdit,
  type ProcessPublishWhenReady,
} from 'thefactory-ui/headless'
import {
  DeliverySettingsPanel,
  MergeProgressList,
  PublicationChip,
  PublishCard,
  PublishNowAction,
} from 'thefactory-ui/web'
import { ProcessCleanupBody } from '../../src/web/compound/process/signoff/ProcessCleanupCard'
import { RunSignoffBaseCard } from '../../src/web/compound/process/RunSignoffBase'
import type { Scene, SceneState } from '../showcase/types'
import {
  CONTEXT_DOC_CLEANUP,
  DELIVERY_FORM_STATES,
  MERGE_STATES,
  PUBLICATION_STATES,
  PUBLISH_NOW_STATES,
  PUBLISH_STATES,
  RUN_SIGN_OFF_BASE_STATES,
  deliveryAfterCleanUp,
  deliveryCleanUp,
  deliveryFormDraft,
  deliveryFormView,
  publishBringInBase,
  publishCardView,
  withWhenReady,
  type DeliveryFormState,
  type MergeStateId,
  type PublishState,
} from './prFirstDeliveryFixtures'

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>
const phone = (node: ReactNode) => <div className="w-[390px] max-w-full p-4">{node}</div>
const noop = () => undefined
const kept = async () => true

function DeliveryForm({ state: initial }: { state: DeliveryFormState }) {
  const [state, setState] = useState(initial)
  const [draft, setDraft] = useState<DeliveryFormDraft>(() => deliveryFormDraft(state))
  return (
    <DeliverySettingsPanel
      view={deliveryFormView(state, draft)}
      draft={draft}
      error={state.error ?? null}
      onChange={setDraft}
      onSave={kept}
      onReset={() => setDraft(deliveryFormDraft(state))}
      {...deliveryCleanUp(state, draft, (press) => {
        const next = deliveryAfterCleanUp(state, press)
        setState(next)
        if (press === 'turn-off') setDraft(deliveryFormDraft(next))
      })}
    />
  )
}

const DELIVERY_STATE_TEXT: Record<string, { title: string; description: string }> = {
  'group-default': {
    title: 'A main group, nothing set',
    description:
      'Off, with the default template previewed. Type in the template to see the name change.',
  },
  'group-pr-first': {
    title: 'A main group, pull request first',
    description: 'Its own template, base branch dev and squash pinned.',
  },
  typing: {
    title: 'Typing a template',
    description: 'The preview follows each key, and Save and Undo changes appear.',
  },
  'bad-template': {
    title: 'A template that would share branches',
    description: 'It needs {ticket} or {runid8}: Save waits and there is no preview.',
  },
  'bad-base': { title: 'A base branch git would refuse', description: 'Said under the field.' },
  'project-inherits': {
    title: 'A project taking its group’s',
    description:
      'Empty fields show what comes from the group, and each switch starts on the group’s answer.',
  },
  'project-overrides': {
    title: 'A project with its own',
    description: 'Its own template, pull requests off and rebase, over the group’s.',
  },
  scope: {
    title: 'On a scope group',
    description: 'A scope group’s delivery reaches no project, so the form is read-only.',
  },
  'title-template': {
    title: 'A pull request title template',
    description:
      'Typed as {ticket} {ticketTitle}: the preview fills it for a sample ticket, and Save appears.',
  },
  'title-inherited': {
    title: 'A project with its own title template',
    description:
      'Its own [{ticket}] {ticketTitle} over the group’s, previewed. Empty, it would take the group’s.',
  },
  'bad-title': {
    title: 'A title template naming something unknown',
    description:
      'Only {ticket} and {ticketTitle} are filled: the reason sits under the field and Save waits. The backend refuses the same.',
  },
  'save-failed': {
    title: 'A save failed',
    description: 'Shown saved at once; when refused it comes back unsaved, with why.',
  },
  'group-deletes-merged': {
    title: 'A main group that deletes merged branches',
    description: 'On or Off only. The first clean-up is each project’s own, so none is shown here.',
  },
  'clean-up': {
    title: 'First clean-up',
    description:
      'Opens under the switch once it is saved as on. Nothing is deleted until the press; Turn off sets the project’s own value to off.',
  },
  'clean-up-kept-shown': {
    title: 'First clean-up, what is kept',
    description: 'Each branch that stays, with why.',
  },
  'clean-up-from-group': {
    title: 'First clean-up, turned on by the group',
    description: 'The project takes its group’s On, and its own first list still waits here.',
  },
  'clean-up-loading': {
    title: 'First clean-up, looking for branches',
    description: 'Shown at once after saving, while the remote is read.',
  },
  'clean-up-one': {
    title: 'First clean-up, one branch',
    description: 'One branch to delete and one kept.',
  },
  'clean-up-nothing': {
    title: 'First clean-up, nothing to delete',
    description: 'Still confirmed once: Start lets it happen by itself from now on.',
  },
  'clean-up-problem': {
    title: 'First clean-up, branches not read',
    description: 'Why, with Try again. There is nothing to confirm.',
  },
  'clean-up-paused': {
    title: 'Clean-up confirmed before, now paused',
    description: 'Something stops it: why, with Try again. No list and nothing to delete.',
  },
  'clean-up-running': {
    title: 'Clean-up confirmed before, running',
    description: 'Nothing stops it, so nothing is shown under the switch.',
  },
  'clean-up-refused': {
    title: 'First clean-up, the press failed',
    description: 'Said done at once; when refused the list comes back, with why.',
  },
  'clean-up-changed': {
    title: 'First clean-up, the list changed',
    description:
      'It changed between being drawn and the press: nothing is sent, and the fresh list is shown.',
  },
  'clean-up-done': {
    title: 'First clean-up, done',
    description: 'One line in place of the card.',
  },
  'clean-up-started': {
    title: 'First clean-up, started with nothing to delete',
    description: 'One line in place of the card.',
  },
  'clean-up-one-kept': {
    title: 'First clean-up, one branch stayed',
    description: 'It changed between the list and the press, so it was kept, with why.',
  },
}

const deliveryStates: SceneState[] = Object.entries(DELIVERY_FORM_STATES).flatMap(([id, state]) => {
  const text = DELIVERY_STATE_TEXT[id]!
  return [
    { id, ...text, render: () => page(<DeliveryForm state={state} />) },
    ...(id === 'group-pr-first' ||
    id === 'project-inherits' ||
    id === 'title-template' ||
    id === 'clean-up'
      ? [
          {
            id: `${id}-phone`,
            title: `${text.title}, on a phone`,
            description: 'The small-screen width: the mobile app’s native section follows this.',
            render: () => phone(<DeliveryForm state={state} />),
          },
        ]
      : []),
  ]
})

function Publish({ state, stopping = false }: { state: PublishState; stopping?: boolean }) {
  const [edits, setEdits] = useState<Record<string, ProcessPublishEdit>>(
    () => state.edits ?? Object.fromEntries(state.data.repos.map((r) => [r.projectId, r])),
  )
  const [chosen, setChosen] = useState<Record<string, ProcessPublishWhenReady>>({})
  const view = publishCardView({ ...withWhenReady(state, chosen), edits })
  const bringInBase = publishBringInBase(state)
  return (
    <PublishCard
      view={view}
      {...(bringInBase ? { bringInBase, onBringInBase: noop } : {})}
      onEdit={(projectId, field, value) =>
        setEdits((was) => ({ ...was, [projectId]: { ...was[projectId]!, [field]: value } }))
      }
      onPublish={noop}
      onStop={noop}
      initialStopping={stopping}
      onPublishWhenReady={(runId) => setChosen((was) => ({ ...was, [runId]: 'chosen' }))}
      onWithdrawWhenReady={(runId) => setChosen((was) => ({ ...was, [runId]: 'offered' }))}
    />
  )
}

const PUBLISH_STATE_TEXT: Record<string, { title: string; description: string }> = {
  ready: {
    title: 'One repo, ready',
    description:
      'The branch the short name makes, the PR title and the account. Edit either field.',
  },
  group: {
    title: 'A group run’s repos',
    description:
      'Each repo with changes gets its own branch and pull request; one with none says so.',
  },
  editing: { title: 'Editing the short name', description: 'The branch name follows it.' },
  'no-branch': {
    title: 'Nothing to name it from',
    description: 'A short name with no words, and an empty title: Publish waits.',
  },
  'no-account': {
    title: 'No account to push with',
    description: 'Publish waits, and the card says where to add one.',
  },
  'two-accounts': {
    title: 'Two accounts',
    description: 'Repos pushed as different accounts: each repo says its own.',
  },
  publishing: {
    title: 'Publishing',
    description: 'Shown at once on the press; the fields lock and a second press does nothing.',
  },
  failed: { title: 'Publishing failed', description: 'Back to the card with why, nothing lost.' },
  'waits-offered': {
    title: 'Waiting on the run underneath',
    description:
      'Started on top of a run not brought in yet: why is said before any press, Open pull request is off, and Publish when ready opens it by itself once that run allows.',
  },
  'waits-chosen': {
    title: 'Publishing once ready',
    description:
      'The person chose Publish when ready: it opens by itself once the run underneath allows, exactly once. Don’t wait takes the choice back.',
  },
  conflict: {
    title: 'Publishing conflicted with the base',
    description:
      'The publish was refused because the work conflicts with dev: the error says where, and Bring in dev sits beside it. It merges dev in, runs the checks again, then publishes to the same pull request. Open pull request steps back.',
  },
  'conflict-bringing-in': {
    title: 'Bringing the base in',
    description:
      'Shown working at once on the press: the button says Bringing in dev… and Open pull request stays off until the gate is answered.',
  },
  notices: {
    title: 'Notices under a repo',
    description:
      'What to look at before publishing — a one-word short name, a PR Text section its template has and it lacks — under each repo. They never stop Open pull request.',
  },
}

const publishStates: SceneState[] = [
  ...Object.entries(PUBLISH_STATES).map(([id, state]) => ({
    id,
    ...PUBLISH_STATE_TEXT[id]!,
    render: () => page(<Publish state={state} />),
  })),
  {
    id: 'ready-phone',
    title: 'One repo, on a phone',
    render: () => phone(<Publish state={PUBLISH_STATES.ready!} />),
  },
  {
    id: 'notices-phone',
    title: 'Notices under a repo, on a phone',
    render: () => phone(<Publish state={PUBLISH_STATES.notices!} />),
  },
  {
    id: 'loading',
    title: 'Reading the repos',
    render: () =>
      page(<PublishCard view={undefined} onEdit={noop} onPublish={noop} onStop={noop} />),
  },
  {
    id: 'read-failed',
    title: 'The repos could not be read',
    render: () =>
      page(
        <PublishCard
          view={undefined}
          readError="The repos to publish could not be read."
          onEdit={noop}
          onPublish={noop}
          onStop={noop}
        />,
      ),
  },
  {
    id: 'stop',
    title: 'Stopping asks first',
    description: 'Stop ends the run, so it always confirms.',
    overlay: true,
    render: () => <Publish state={PUBLISH_STATES.ready!} stopping />,
  },
]

const PUBLISH_NOW_TEXT: Record<string, { title: string; description: string }> = {
  idle: {
    title: 'Publish now, on a stopped run',
    description:
      'In the run’s header and on a stopped leg’s card: the work as it is now goes up as its pull request, and the run stays at its stop.',
  },
  publishing: { title: 'Publish now, on its way', description: 'Shown at once on the press.' },
  sent: {
    title: 'Publish now, sent',
    description: 'The pull request chip beside the title follows the run.',
  },
  refused: {
    title: 'Publish now, refused',
    description:
      'Work started on top of a run not brought in yet: why is said under the button, nothing is pushed.',
  },
}

const publishNowStates: SceneState[] = Object.entries(PUBLISH_NOW_STATES).map(([id, state]) => ({
  id,
  ...PUBLISH_NOW_TEXT[id]!,
  render: () => page(<PublishNowAction state={state} onPress={noop} />),
}))

const PUBLICATION_TEXT: Record<keyof typeof PUBLICATION_STATES, string> = {
  open: 'In review: the pull request is open. On the run’s header and each group leg.',
  merged: 'Its pull request was merged.',
  closed: 'Its pull request was closed without merging.',
  'no-pull-request': 'Pushed to a host with no pull requests: the badge, and no link.',
}

const publicationStates: SceneState[] = [
  ...(Object.keys(PUBLICATION_STATES) as (keyof typeof PUBLICATION_STATES)[]).map((id) => ({
    id,
    title: PUBLICATION_STATES[id].badge.label,
    description: PUBLICATION_TEXT[id],
    render: () => page(<PublicationChip view={PUBLICATION_STATES[id]} />),
  })),
  {
    id: 'sign-off',
    title: 'At the sign-off',
    description: 'Above how the work is merged, with the published branch named.',
    render: () =>
      page(
        <div className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
          <PublicationChip view={PUBLICATION_STATES.open} withBranch />
        </div>,
      ),
  },
  {
    id: 'sign-off-conflict',
    title: 'At the sign-off, conflicting with its base',
    description:
      'Under the In review chip: the branch under review conflicts with dev. The badge, the sentence, the conflicting files, the warning that approving would stop on them, and Bring in dev, which resolves them and updates the same pull request.',
    render: () =>
      page(
        <RunSignoffBaseCard
          rows={RUN_SIGN_OFF_BASE_STATES['sign-off-conflict']}
          onBringIn={noop}
        />,
      ),
  },
  {
    id: 'sign-off-bringing-in',
    title: 'At the sign-off, bringing the base in',
    description: 'Shown working at once on the press, before the host answers.',
    render: () =>
      page(
        <RunSignoffBaseCard
          rows={RUN_SIGN_OFF_BASE_STATES['sign-off-bringing-in']}
          onBringIn={noop}
        />,
      ),
  },
  {
    id: 'sign-off-pushed',
    title: 'At the sign-off, commits pushed since publish',
    description:
      'Someone pushed a commit to the published pull request: the card says how many and offers Bring them in, which merges them into the work, runs the checks again and updates the pull request.',
    render: () =>
      page(
        <RunSignoffBaseCard
          rows={RUN_SIGN_OFF_BASE_STATES['sign-off-pushed']}
          onBringIn={noop}
          onBringInPushed={noop}
        />,
      ),
  },
  {
    id: 'sign-off-pushed-bringing-in',
    title: 'At the sign-off, bringing the pushed commits in',
    description: 'Shown working at once on the press, before the host answers.',
    render: () =>
      page(
        <RunSignoffBaseCard
          rows={RUN_SIGN_OFF_BASE_STATES['sign-off-pushed-bringing-in']}
          onBringIn={noop}
          onBringInPushed={noop}
        />,
      ),
  },
  {
    id: 'sign-off-brought-in',
    title: 'At the sign-off, after the bring-in',
    description:
      'Back at the sign-off with dev brought in: the same pull request reads Up to date, with nothing to do.',
    render: () =>
      page(
        <RunSignoffBaseCard
          rows={RUN_SIGN_OFF_BASE_STATES['sign-off-brought-in']}
          onBringIn={noop}
        />,
      ),
  },
]

const MERGE_TEXT: Record<MergeStateId, { title: string; description: string }> = {
  'bringing-in-base': {
    title: 'Bringing in the base',
    description: 'Accept fetches the base and brings it into the pull request first.',
  },
  'waiting-for-checks': {
    title: 'Waiting for checks',
    description:
      'Waits for the required checks, however long they take; the checks are one click away.',
  },
  merged: { title: 'Merged', description: 'Merged with the repo’s method.' },
  'already-merged': {
    title: 'Already merged',
    description: 'Someone merged it on the host: nothing to do.',
  },
  conflict: {
    title: 'A conflict',
    description: 'The base changed the same lines: Resolve it sends it to an agent, as today.',
  },
  'checks-failed': {
    title: 'Checks failed',
    description: 'Names the checks that failed; the run waits with retry and send to developer.',
  },
  legs: {
    title: 'A group’s legs',
    description: 'In the order they build on each other: one merged, the next waiting for checks.',
  },
}

const mergeStates: SceneState[] = (Object.keys(MERGE_STATES) as MergeStateId[]).map((id) => ({
  id,
  ...MERGE_TEXT[id],
  render: () => page(<MergeProgressList rows={MERGE_STATES[id]} onResolve={noop} onOpen={noop} />),
}))

function ContextDocCleanup() {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-(--border-subtle) bg-(--surface-raised) px-5 py-4">
      <div className="flex flex-col gap-1">
        <div className="text-[14px] font-semibold text-(--text-primary)">
          {PROCESS_CLEANUP_COPY.title}
        </div>
        <div className="text-[12.5px] text-(--text-secondary)">
          {processCleanupHeadline(CONTEXT_DOC_CLEANUP.list!)}
        </div>
      </div>
      <ProcessCleanupBody cleanup={CONTEXT_DOC_CLEANUP} />
    </section>
  )
}

export const PR_FIRST_DELIVERY_SCENES: Scene[] = [
  {
    id: 'delivery-settings',
    title: 'Delivery in Settings',
    component: 'DeliverySettingsPanel',
    group: 'Settings',
    description:
      'A group’s or a project’s delivery, under its sign-off outputs in Settings on all three apps: the branch name template with a live preview, the base branch, pull request first, the merge method, and deleting merged branches with its first clean-up. A project’s empty fields take its group’s.',
    states: deliveryStates,
  },
  {
    id: 'publish-card',
    title: 'Open pull request',
    component: 'PublishCard',
    group: 'Process',
    description:
      'The publish stop of a pull-request-first run, in its Needs you card: each repo with its branch name and PR title, both editable, the account it is pushed as, and Publish or Stop. A group run shows every leg on one card.',
    states: publishStates,
  },
  {
    id: 'publish-now',
    title: 'Publish now',
    component: 'RunPublishNow',
    group: 'Process',
    description:
      'A stopped pull-request-first run’s work published as it stands, without leaving its stop: in the run’s header and on a stopped leg’s card on the group page. A later publish at its gate goes on top.',
    states: publishNowStates,
  },
  {
    id: 'publication-badge',
    title: 'In review and the pull request',
    component: 'PublicationChip',
    group: 'Process',
    description:
      'A published run’s badge and pull request link, on the run’s header, each group leg and the sign-off.',
    states: publicationStates,
  },
  {
    id: 'merge-progress',
    title: 'Merging after Accept',
    component: 'MergeProgressList',
    group: 'Process',
    description:
      'Each repo’s merge after Accept: bringing in the base, waiting for checks, merged or already merged, a conflict or failed checks, with the existing resolve.',
    states: mergeStates,
  },
  {
    id: 'cleanup-context-docs',
    title: 'Context docs in the cleanup list',
    component: 'ProcessCleanupBody',
    group: 'Process',
    description:
      'Context docs the run’s features pointed to that exist only in the checkout: named as context docs with their reason, and kept unless ticked.',
    states: [
      {
        id: 'unticked',
        title: 'Unticked by default',
        description:
          'One left as the run listed it, one the person ticked, beside the run’s captures.',
        render: () => page(<ContextDocCleanup />),
      },
      { id: 'phone', title: 'On a phone', render: () => phone(<ContextDocCleanup />) },
    ],
  },
]
