import { ScrollView, View } from 'react-native'
import GroupSignOff from '../../src/native/compound/process/signoff/GroupSignOff'
import { useNativeTheme } from '../../src/native/hooks/useNativeTheme'
import {
  HANDOFF_UPLOAD,
  REVIEW_HANDOFF_CASES,
  useReviewHandoffDemo,
  type ReviewHandoffCase,
} from '../scenes/groupReviewHandoffFixtures'
import { EVIDENCE_ROUTES } from '../scenes/evidenceLinksFixtures'
import { OnFixtures } from '../scenes/onFixtures'
import type { NativeView } from './views'

const noop = () => {}
const refused = async () => false
function Board({ id }: { id: ReviewHandoffCase }) {
  const { theme } = useNativeTheme()
  const demo = useReviewHandoffDemo(id)
  return (
    <OnFixtures routes={EVIDENCE_ROUTES}>
      <ScrollView style={{ flex: 1, backgroundColor: theme.surface.base }}>
        <View style={{ width: 980, maxWidth: '100%', padding: 12 }}>
          <GroupSignOff
            screen={demo.screen}
            outputs={demo.outputs}
            outputActions={demo.outputActions}
            {...(demo.removeAttachment ? { onRemoveAttachment: demo.removeAttachment } : {})}
            {...(demo.removeConfirming ? { removeConfirming: demo.removeConfirming } : {})}
            handoffAdd={{ upload: HANDOFF_UPLOAD, ...(demo.addOpen ? { open: true } : {}) }}
            onDecide={refused}
            onDeliverHandoff={demo.deliver}
            onComplete={demo.complete}
            onRetry={refused}
            onCopy={(text: string) => navigator.clipboard.writeText(text)}
            onOpenRun={noop}
            renderEvidence={() => null}
          />
        </View>
      </ScrollView>
    </OnFixtures>
  )
}

export const GROUP_REVIEW_HANDOFF_VIEWS: NativeView[] = REVIEW_HANDOFF_CASES.map((id) => ({
  id: `group-sign-off-handoff-${id}`,
  title: `Review handoff · ${id}`,
  render: () => <Board key={id} id={id} />,
}))
