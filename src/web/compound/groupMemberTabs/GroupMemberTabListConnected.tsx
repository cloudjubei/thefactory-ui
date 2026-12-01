import { useEffect, type ReactNode } from 'react'
import { useGroupMemberTab, type MemberTabKey } from '../../../headless'
import GroupMemberTabList from './GroupMemberTabList'

export type GroupMemberTabListConnectedProps = {
  groupId: string
  tab: MemberTabKey
  onOpen: (projectId: string) => void
  iconOf?: (projectId: string) => ReactNode
}

/**
 * A group's Files, Git or Knowledge tab as web and desktop host it: the members
 * read when the tab opens and again whenever the window comes back into view.
 */
export default function GroupMemberTabListConnected({
  groupId,
  tab,
  onOpen,
  iconOf,
}: GroupMemberTabListConnectedProps) {
  const { rows, loaded, error, refresh } = useGroupMemberTab(groupId, tab)

  useEffect(() => {
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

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
