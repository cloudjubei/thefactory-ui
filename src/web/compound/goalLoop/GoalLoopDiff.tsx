import { useMemo, useState } from 'react'
import { GOAL_LOOP_COPY, goalLoopDiffView, type GoalLoopDiffState } from '../../../headless'
import { IconChevron } from '../../icons'
import Spinner from '../../primitives/Spinner'
import { StructuredUnifiedDiff } from '../diff'
import GitFilePath from '../git/common/GitFilePath'
import GitFileStatusIcon from '../git/common/GitFileStatusIcon'

export type GoalLoopDiffProps = {
  state: GoalLoopDiffState
  /** Starts with the change on the screen. */
  open?: boolean
  onReadAgain: () => void
}

const BOX_CLASS = 'min-w-0 overflow-hidden rounded-lg border border-(--border-subtle)'
const LINE_CLASS = 'flex w-full items-center gap-2 px-3 py-2 text-left'

function ReadDiff({
  diff,
  open: startsOpen,
}: {
  diff: Extract<GoalLoopDiffState, { state: 'read' }>['diff']
  open: boolean
}) {
  const [open, setOpen] = useState(startsOpen)
  const view = useMemo(() => goalLoopDiffView(diff), [diff])
  const several = view.changes.length > 1
  return (
    <div className={BOX_CLASS}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`${LINE_CLASS} hover:bg-(--surface-hover)`}
      >
        <IconChevron className={`size-3 transition-transform ${open ? 'rotate-90' : ''}`} />
        <span>{view.files}</span>
        <span className="text-(--status-done-soft-fg)">{view.added}</span>
        <span className="text-(--status-stuck-soft-fg) dark:text-red-300">{view.removed}</span>
      </button>
      {open && view.changes.length > 0 ? (
        <>
          <div className="flex flex-col gap-0.5 border-t border-(--border-subtle) px-3 py-2 font-mono text-[12px] text-(--text-secondary) [overflow-wrap:anywhere]">
            {view.changes.map((file) => (
              <span key={file.path}>{file.path}</span>
            ))}
          </div>
          {view.changes.map((file) => (
            <div key={file.path} className="border-t border-(--border-subtle)">
              {several ? (
                <div className="flex items-center gap-2 border-b border-(--border-subtle) bg-(--surface-muted) px-3 py-1.5">
                  <GitFileStatusIcon status={file.status} />
                  <div className="min-w-0 flex-1">
                    <GitFilePath file={file} />
                  </div>
                </div>
              ) : null}
              {file.patch ? (
                <StructuredUnifiedDiff legible patch={file.patch} />
              ) : (
                <div className="px-3 py-2 text-(--text-muted)">{file.note}</div>
              )}
            </div>
          ))}
        </>
      ) : null}
    </div>
  )
}

/** One change: its size, and once opened its files and lines. While it is read, or could not be, it says so. */
export default function GoalLoopDiff({ state, open = false, onReadAgain }: GoalLoopDiffProps) {
  if (state.state === 'read') return <ReadDiff diff={state.diff} open={open} />
  return (
    <div className={BOX_CLASS}>
      {state.state === 'reading' ? (
        <div className={`${LINE_CLASS} text-(--text-secondary)`}>
          <Spinner size={14} />
          {GOAL_LOOP_COPY.signOff.reading}
        </div>
      ) : (
        <div role="alert" className={`${LINE_CLASS} flex-wrap text-(--status-stuck-soft-fg)`}>
          {state.error}
          <button
            type="button"
            onClick={onReadAgain}
            className="font-medium text-(--accent-primary) hover:underline"
          >
            {GOAL_LOOP_COPY.diffAgain}
          </button>
        </div>
      )}
    </div>
  )
}
