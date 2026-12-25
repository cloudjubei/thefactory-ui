import type { ReactNode } from 'react'
import { GOAL_LOOP_COPY } from '../../../headless'
import { useIsNarrowViewport } from '../../hooks/useIsNarrowViewport'
import { IconClose } from '../../icons'
import { BottomSheet } from '../../primitives/BottomSheet'
import { Modal } from '../../primitives/Modal'

export type GoalLoopPanelFrameProps = {
  title: string
  /** The pill beside the title. */
  pill?: ReactNode
  /** What stands before the close button. */
  actions?: ReactNode
  /** What stays in reach under the panel's content. */
  footer?: ReactNode
  /** Nearly the whole window, for a panel of two columns. */
  wide?: boolean
  onClose: () => void
  /** Scrolls by itself: the frame only gives it the room. */
  children: ReactNode
}

const BODY_CLASS = 'flex min-h-0 flex-1 flex-col text-[13px] leading-[1.45] text-(--text-primary)'

/** The frame of a round and of a sign-off: over the page from the right edge, and a sheet on a small screen. */
export default function GoalLoopPanelFrame({
  title,
  pill,
  actions,
  footer,
  wide = false,
  onClose,
  children,
}: GoalLoopPanelFrameProps) {
  const narrow = useIsNarrowViewport()
  const heading = (
    <span className="flex items-center gap-2.5 text-[15px] font-semibold text-(--text-primary)">
      {title}
      {pill}
    </span>
  )
  if (narrow) {
    return (
      <BottomSheet isOpen onClose={onClose} ariaLabel={title} surface="overlay">
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center gap-2 border-b border-(--border-subtle) px-4 pb-2">
            {heading}
            <span className="ml-auto flex items-center">
              {actions}
              <button
                type="button"
                onClick={onClose}
                aria-label={GOAL_LOOP_COPY.round.close}
                className="inline-flex size-8 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover)"
              >
                <IconClose className="size-4" />
              </button>
            </span>
          </div>
          <div className={BODY_CLASS}>{children}</div>
          {footer ? (
            <div className="shrink-0 border-t border-(--border-subtle) px-4 py-3">{footer}</div>
          ) : null}
        </div>
      </BottomSheet>
    )
  }
  return (
    <Modal
      isOpen
      onClose={onClose}
      placement="right"
      title={heading}
      headerActions={actions}
      contentClassName="flex min-h-0 flex-col overflow-hidden! p-0!"
      panelClassName={wide ? 'max-w-[min(1080px,94%)]!' : 'max-w-[440px]!'}
      {...(footer ? { footer: <div className="px-1">{footer}</div> } : {})}
    >
      <div className={BODY_CLASS}>{children}</div>
    </Modal>
  )
}
