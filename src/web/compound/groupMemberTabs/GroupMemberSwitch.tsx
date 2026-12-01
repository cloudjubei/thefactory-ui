import { ALL_MEMBERS, GROUP_MEMBER_TAB_TEXT, memberOptions } from '../../../headless'
import SegmentedControl from '../../primitives/SegmentedControl'

export type GroupMemberSwitchProps = {
  /** The group's members, in its order. */
  members: readonly { id: string; title: string }[]
  /** The member shown now. */
  projectId: string
  /** Opens another member's tab, or every member (`undefined`) — the tab's list. */
  onChange: (projectId: string | undefined) => void
}

/**
 * Above a member's tab inside its group: hop to another member's same tab, or
 * back to every member, without leaving the group.
 */
export default function GroupMemberSwitch({
  members,
  projectId,
  onChange,
}: GroupMemberSwitchProps) {
  const titleOf = (id: string) => members.find((m) => m.id === id)?.title ?? id
  return (
    <div className="shrink-0 overflow-x-auto border-b border-(--border-subtle) px-3 py-2">
      <SegmentedControl
        size="sm"
        ariaLabel={GROUP_MEMBER_TAB_TEXT.switchLabel}
        value={projectId}
        onChange={(value) => onChange(value === ALL_MEMBERS ? undefined : value)}
        options={memberOptions(
          members.map((m) => ({ projectId: m.id })),
          titleOf,
        ).map((o) => ({ value: o.value, label: o.label }))}
      />
    </div>
  )
}
