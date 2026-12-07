import type { ReactNode } from 'react'
import {
  groupRunAddLegButton,
  groupRunAddLegView,
  type GroupRunAddLegInput,
} from '../../src/headless'
import GroupRunAddLegDialog, {
  GroupRunAddLegButton,
} from '../../src/web/compound/process/GroupRunAddLegDialog'
import type { Scene } from '../showcase/types'
import {
  ADD_LEG_GROUP_TITLE,
  ADD_LEG_HANDED_OFF_RUN,
  ADD_LEG_INPUTS,
  ADD_LEG_RUN,
} from './groupRunAddLegFixtures'

const noop = () => {}

const page = (node: ReactNode) => <div className="w-[720px] max-w-full p-4">{node}</div>

function Dialog({ input }: { input: GroupRunAddLegInput }) {
  return (
    <GroupRunAddLegDialog
      view={groupRunAddLegView(ADD_LEG_RUN, input, ADD_LEG_GROUP_TITLE)}
      picked={input.draft}
      onClose={noop}
      onPickProject={noop}
      onPickStory={noop}
      onPickAfter={noop}
      onConfirm={noop}
    />
  )
}

function Header({ adding, closed }: { adding?: string; closed?: boolean }) {
  const view = groupRunAddLegButton(closed ? ADD_LEG_HANDED_OFF_RUN : ADD_LEG_RUN, adding)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">
          {ADD_LEG_RUN.title}
        </span>
        <GroupRunAddLegButton view={view} onOpen={noop} />
      </div>
      {view.adding ? (
        <div className="text-[12px] text-(--text-secondary)">{view.adding}</div>
      ) : null}
      {view.closed ? (
        <div className="text-[12px] text-(--text-secondary)">{view.closed}</div>
      ) : null}
    </div>
  )
}

const dialogState = (
  id: string,
  title: string,
  description: string,
  input: GroupRunAddLegInput,
) => ({
  id,
  title,
  description,
  overlay: true,
  render: () => <Dialog input={input} />,
})

export const GROUP_RUN_ADD_LEG_SCENES: Scene[] = [
  {
    id: 'group-run-add-leg',
    title: 'Add a repo from the group run page',
    component: 'GroupRunAddLegDialog',
    group: 'Process',
    description:
      'A group run still going takes another repo from its page, on web and phone, without a chat: any project — one outside the group joins it — on one of its stories or a new one started from the group story, and the leg it starts after. The dialog closes at once and the page says it is adding; a refusal opens it again with why, all picked kept.',
    states: [
      {
        id: 'button',
        title: 'The button on the page',
        render: () => page(<Header />),
      },
      {
        id: 'closed',
        title: 'A run that takes no repo',
        description:
          'Off, with the run’s own reason — here, handed off for colleague review. On a phone a press shows the reason under the button.',
        render: () => page(<Header closed />),
      },
      {
        id: 'adding',
        title: 'Adding',
        description: 'Confirmed: the dialog is gone and the page says it is adding.',
        render: () => page(<Header adding="acme-docs" />),
      },
      dialogState(
        'pick-repo',
        'Pick a repo',
        'Every project; one outside the run’s group is marked as joining it.',
        ADD_LEG_INPUTS.pickRepo,
      ),
      dialogState(
        'pick-story',
        'Pick its story',
        'Its stories with work left — the old pricing page is done, so it is not offered — then one started from the group story.',
        ADD_LEG_INPUTS.pickStory,
      ),
      dialogState(
        'stories-loading',
        'Its stories being read',
        'Said in place of the list.',
        ADD_LEG_INPUTS.storiesLoading,
      ),
      dialogState(
        'no-stories',
        'No story with work left',
        'It points at starting one from the group story.',
        ADD_LEG_INPUTS.noStories,
      ),
      dialogState(
        'from-group-story',
        'A new story from the group story',
        'The story carries the group story’s title and description, with a line back to it, and one feature to work.',
        ADD_LEG_INPUTS.fromGroupStory,
      ),
      dialogState(
        'starts-after',
        'Starts after another leg',
        'What adding it does, said before it is confirmed.',
        ADD_LEG_INPUTS.startsAfter,
      ),
      dialogState(
        'refused',
        'Refused',
        'The run’s reason, with what was picked kept.',
        ADD_LEG_INPUTS.refused,
      ),
    ],
  },
]
