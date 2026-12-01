import type { ProcessGroupRun } from 'thefactory-tools/types'

import { PROCESS_GROUP_PARENT_COPY, processGroupParentLink, useProcessRun } from '../../../headless'

export type ProcessGroupParentLinkProps = {
  group: Pick<ProcessGroupRun, 'groupId' | 'parentRunId' | 'parentStepId'>
  /** Open the group's run whose step this group run carries out. */
  onOpen: (runId: string, groupId: string) => void
}

/**
 * The line under a group run's header that leads back to the group's run whose
 * step it carries out; nothing for a group run started on its own. Native peer:
 * `native/compound/process/ProcessGroupParentLink`.
 */
export default function ProcessGroupParentLink({ group, onOpen }: ProcessGroupParentLinkProps) {
  const { run } = useProcessRun(group.parentRunId)
  const link = processGroupParentLink(group, run)
  if (!link) return null
  return (
    <div className="px-3 pt-2.5">
      <button
        type="button"
        title={PROCESS_GROUP_PARENT_COPY.action}
        onClick={() => onOpen(link.runId, link.groupId)}
        className="inline-flex max-w-full items-center gap-1 truncate rounded-md text-[12px] text-(--text-secondary) hover:text-(--accent-primary)"
      >
        <span className="truncate">{link.label}</span>
        <span aria-hidden>›</span>
      </button>
    </div>
  )
}
