import { useEffect, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { useGroupMemberTab, type MemberTabKey } from '../../../headless'
import GroupMemberTabList from './GroupMemberTabList'

export interface GroupMemberTabListConnectedProps {
  groupId: string
  tab: MemberTabKey
  onOpen: (projectId: string) => void
  iconOf?: (projectId: string) => ReactNode
  /** Calls `onFocus` whenever the host's screen comes back into view; returns the unsubscribe. */
  subscribeFocus?: (onFocus: () => void) => () => void
}

/**
 * A group's Files, Git or Knowledge tab as mobile hosts it: the members read
 * when the screen opens, again when it comes back into view and when the app
 * returns to the foreground.
 */
export default function GroupMemberTabListConnected({
  groupId,
  tab,
  onOpen,
  iconOf,
  subscribeFocus,
}: GroupMemberTabListConnectedProps) {
  const { rows, loaded, error, refresh } = useGroupMemberTab(groupId, tab)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh()
    })
    return () => subscription.remove()
  }, [refresh])

  useEffect(() => subscribeFocus?.(() => void refresh()), [subscribeFocus, refresh])

  return (
    <GroupMemberTabList
      rows={rows}
      loaded={loaded}
      error={error}
      onRetry={() => void refresh()}
      onOpen={onOpen}
      {...(iconOf ? { iconOf } : {})}
    />
  )
}
