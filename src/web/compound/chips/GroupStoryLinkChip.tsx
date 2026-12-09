import { CHAT_MADE_TEXT, useChatActions, useOptionalProjectsGroups } from '../../../headless'
import { IconBoard } from '../../icons'

export type GroupStoryLinkChipProps = {
  groupId: string
  groupStoryId: string
  /** Its title, when the call that made it said; else the chip names its group. */
  title?: string
  /** Opens it. Defaults to the chat's way to a group story; without either the chip opens nothing. */
  onOpen?: (groupId: string, groupStoryId: string) => void
}

/**
 * A group story as a chip, in the reference chips' look: "Group story" and
 * its title — or its group's name, for a link that says no more — opening
 * the group story on a click.
 */
export default function GroupStoryLinkChip({
  groupId,
  groupStoryId,
  title,
  onOpen,
}: GroupStoryLinkChipProps) {
  const chatOpen = useChatActions()?.openGroupStory
  const groupName = useOptionalProjectsGroups()?.groups.find((g) => g.id === groupId)?.title
  const open = onOpen ?? chatOpen
  const name = title ?? groupName
  const body = (
    <>
      <IconBoard className="ref-chip__glyph" />
      <span className={name ? 'ref-chip__tag' : 'ref-chip__label'}>
        {CHAT_MADE_TEXT.groupStory}
      </span>
      {name ? <span className="ref-chip__label ref-chip__title">{name}</span> : null}
    </>
  )
  if (!open) return <span className="ref-chip ref-chip--reference">{body}</span>
  return (
    <button
      type="button"
      className="ref-chip ref-chip--reference ref-chip--link"
      title={CHAT_MADE_TEXT.openGroupStory(name ?? groupStoryId)}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        open(groupId, groupStoryId)
      }}
    >
      {body}
    </button>
  )
}
