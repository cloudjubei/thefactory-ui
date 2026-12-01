import { Pressable, Text, View } from 'react-native'
import type { ProcessGroupRun } from 'thefactory-tools/types'

import { PROCESS_GROUP_PARENT_COPY, processGroupParentLink, useProcessRun } from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

export type ProcessGroupParentLinkProps = {
  group: Pick<ProcessGroupRun, 'groupId' | 'parentRunId' | 'parentStepId'>
  /** Open the group's run whose step this group run carries out. */
  onOpen: (runId: string, groupId: string) => void
}

/** Native peer of web's `ProcessGroupParentLink`: the way back to the group's run this group run is a step of. */
export default function ProcessGroupParentLink({ group, onOpen }: ProcessGroupParentLinkProps) {
  const { theme } = useNativeTheme()
  const { run } = useProcessRun(group.parentRunId)
  const link = processGroupParentLink(group, run)
  if (!link) return null
  return (
    <View style={{ paddingHorizontal: nativeSpace[3], paddingTop: nativeSpace[2] }}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={PROCESS_GROUP_PARENT_COPY.action}
        onPress={() => onOpen(link.runId, link.groupId)}
      >
        <Text numberOfLines={1} style={{ fontSize: 12, color: theme.text.secondary }}>
          {`${link.label} ›`}
        </Text>
      </Pressable>
    </View>
  )
}
