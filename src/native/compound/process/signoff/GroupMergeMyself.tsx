import { useState } from 'react'
import { Text, View } from 'react-native'

import {
  GROUP_HANDOFF_MERGE_TEXT as copy,
  type GroupSignOffMergeMyself,
  useStopDraft,
} from '../../../../headless'
import { nativeSpace } from '../../../../tokens/native'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import { Button } from '../../../primitives/Button'
import { ConfirmDialog } from '../../../primitives/Modal'

/** Complete on a run awaiting review: what it does, then the one action, confirmed first. */
export default function GroupMergeMyself({
  view,
  busy,
  onMerge,
}: {
  view: GroupSignOffMergeMyself
  busy: boolean
  onMerge: () => Promise<boolean>
}) {
  const { theme } = useNativeTheme()
  const [confirming, setConfirming] = useState(false)
  useStopDraft({ open: confirming })
  const disabled = busy || Boolean(view.blocked)
  return (
    <View
      style={{
        gap: nativeSpace[4],
        borderTopWidth: 1,
        borderTopColor: theme.border.subtle,
        paddingTop: 10,
      }}
    >
      <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.detail}</Text>
      {view.blocked ? <Alert variant="info">{view.blocked}</Alert> : null}
      <View style={{ alignSelf: 'flex-start' }}>
        <Button size="sm" variant="primary" disabled={disabled} onPress={() => setConfirming(true)}>
          {view.label}
        </Button>
      </View>
      <ConfirmDialog
        isOpen={confirming && !disabled}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          void onMerge()
        }}
        title={copy.confirmTitle}
        description={copy.confirmDetail(view.detail)}
        confirmLabel={copy.confirmLabel}
      />
    </View>
  )
}
