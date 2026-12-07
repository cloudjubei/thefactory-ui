import { ScrollView, View } from 'react-native'
import { GroupSignOff, useNativeTheme } from 'thefactory-ui/native'
import type { SignOffOutputActions } from 'thefactory-ui/headless'
import { REVIEW_HANDOFF_CASES, reviewHandoffScreen } from '../scenes/groupReviewHandoffFixtures'
import type { NativeView } from './views'

const noop = () => {}
const refused = async () => false
const actions: SignOffOutputActions = {
  startEdit: noop,
  changeDraft: noop,
  cancelEdit: noop,
  saveDraft: refused,
  keepEdit: refused,
}

function Board({ screen }: { screen: ReturnType<typeof reviewHandoffScreen> }) {
  const { theme } = useNativeTheme()
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
      <View style={{ width: 980, maxWidth: '100%', padding: 12 }}>
        <GroupSignOff
          screen={screen}
          outputs={[]}
          outputActions={actions}
          onDecide={refused}
          onDeliverHandoff={refused}
          onRetry={refused}
          onCopy={(text) => navigator.clipboard.writeText(text)}
          onOpenRun={noop}
          renderEvidence={() => null}
        />
      </View>
    </ScrollView>
  )
}

export const GROUP_REVIEW_HANDOFF_VIEWS: NativeView[] = REVIEW_HANDOFF_CASES.map((id) => ({
  id: `group-sign-off-handoff-${id}`,
  title: `Review handoff · ${id}`,
  render: () => <Board key={id} screen={reviewHandoffScreen(id)} />,
}))
