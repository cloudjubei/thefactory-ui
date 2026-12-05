import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { groupRunAddLegButton, groupRunAddLegView } from '../../src/headless'
import GroupRunAddLegDialog, {
  GroupRunAddLegButton,
} from '../../src/native/compound/process/GroupRunAddLegDialog'
import {
  ADD_LEG_GROUP_TITLE,
  ADD_LEG_HANDED_OFF_RUN,
  ADD_LEG_INPUTS,
  ADD_LEG_RUN,
} from '../scenes/groupRunAddLegFixtures'
import type { NativeView } from './views'

const noop = () => {}

function Phone({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ width: 390, maxWidth: '100%', padding: 12, gap: 8 }}>{children}</View>
    </ScrollView>
  )
}

type DialogState = keyof typeof ADD_LEG_INPUTS

function AddLeg({ state }: { state: string }) {
  if (state in ADD_LEG_INPUTS) {
    const input = ADD_LEG_INPUTS[state as DialogState]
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
  const button = groupRunAddLegButton(
    state === 'closed' ? ADD_LEG_HANDED_OFF_RUN : ADD_LEG_RUN,
    state === 'adding' ? 'acme-docs' : undefined,
  )
  return (
    <Phone>
      <GroupRunAddLegButton view={button} onOpen={noop} />
      {button.adding ? <Text style={{ fontSize: 12 }}>{button.adding}</Text> : null}
    </Phone>
  )
}

/**
 * "Add a repo" on a group run's page — `?state=button|closed|adding|pickRepo|pickStory|
 * storiesLoading|noStories|fromGroupStory|startsAfter|refused`.
 */
export const GROUP_RUN_ADD_LEG_VIEWS: NativeView[] = [
  {
    id: 'group-run-add-leg',
    title: 'Add a repo from the group run page',
    render: (address) => <AddLeg state={address.get('state') ?? 'button'} />,
  },
]
