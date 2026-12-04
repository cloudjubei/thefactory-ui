import { Text, View } from 'react-native'

import { useProcessRun } from '../../../../headless'
import { useNativeTheme } from '../../../hooks/useNativeTheme'
import Alert from '../../../primitives/Alert'
import RunPendingChanges from '../RunPendingChanges'

export type GroupLegChangesProps = {
  runId: string
  /** The repo's name, above its changes. */
  name: string
}

/** Native peer of web's `GroupLegChanges`: a leg's changes not started, started or withdrawn from the group sign-off. */
export default function GroupLegChanges({ runId, name }: GroupLegChangesProps) {
  const { theme } = useNativeTheme()
  const { run, startChanges, withdrawChange, actionError } = useProcessRun(runId)
  if (!run) return null
  return (
    <View>
      <Text
        style={{
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
          color: theme.text.muted,
        }}
      >
        {name}
      </Text>
      <RunPendingChanges run={run} onStart={startChanges} onRemove={withdrawChange} />
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
    </View>
  )
}
