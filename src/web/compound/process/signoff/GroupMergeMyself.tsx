import { useState } from 'react'

import {
  GROUP_HANDOFF_MERGE_TEXT as copy,
  type GroupSignOffMergeMyself,
  useStopDraft,
} from '../../../../headless'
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
  const [confirming, setConfirming] = useState(false)
  useStopDraft({ open: confirming })
  const disabled = busy || Boolean(view.blocked)
  return (
    <div className="flex flex-col gap-2 border-t border-(--border-subtle) pt-2.5">
      <span className="text-[12.5px] text-(--text-secondary)">{view.detail}</span>
      {view.blocked ? <Alert variant="info">{view.blocked}</Alert> : null}
      <Button
        size="sm"
        variant="primary"
        className="w-fit"
        disabled={disabled}
        onClick={() => setConfirming(true)}
      >
        {view.label}
      </Button>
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
    </div>
  )
}
