import { useCallback } from 'react'
import { Text, View } from 'react-native'

import { GROUP_SIGN_OFF_TEXT, useProjects, useRunSignOffAttachments } from '../../../headless'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import SignOffAttachmentList from './signoff/SignOffAttachmentList'

export interface RunSignOffAttachmentsProps {
  runId: string
  /** The run's park, so a new stop reads the list again. */
  parkedAt: number | undefined
}

/**
 * Native peer of web's `RunSignOffAttachments`: what a run's sign-off attaches
 * to its pull request and Slack post, each with Remove while the run goes on —
 * asked first, gone at once. Nothing when it attaches nothing.
 */
export default function RunSignOffAttachments({ runId, parkedAt }: RunSignOffAttachmentsProps) {
  const { theme } = useNativeTheme()
  const { allProjects } = useProjects()
  const nameOf = useCallback(
    (projectId: string) => allProjects.find((p) => p.id === projectId)?.title || projectId,
    [allProjects],
  )
  const list = useRunSignOffAttachments(runId, nameOf, parkedAt)
  if (list.rows.length === 0 && !list.actionError) return null
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 12.5, color: theme.text.muted }}>{GROUP_SIGN_OFF_TEXT.attach}</Text>
      <SignOffAttachmentList
        rows={list.rows}
        {...(list.canRemove ? { onRemove: list.remove } : {})}
      />
      {list.actionError ? <Alert variant="error">{list.actionError}</Alert> : null}
    </View>
  )
}
