import type { ReactNode } from 'react'
import { TEST_APP_PAGE_COPY as TEXT, type TestAppPageCover } from '../../../headless'
import { Button } from '../../primitives/Button'
import Spinner from '../../primitives/Spinner'

export type TestAppPageViewProps = {
  /** What stands in place of the page; the page shows without one. */
  cover?: TestAppPageCover
  onStartAgain: () => void
  /** The page itself: it stays mounted under a cover, so it opens at the size it will show at. */
  children: ReactNode
}

/** The app of a run's test beside the run's chat: that it is opening, the page, or that the test stopped. */
export default function TestAppPageView({ cover, onStartAgain, children }: TestAppPageViewProps) {
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col" inert={!!cover}>
        {children}
      </div>
      {cover ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-(--surface-muted) p-6">
          {cover.kind === 'opening' ? (
            <div role="status" className="flex items-center gap-2 text-sm text-(--text-secondary)">
              <span aria-hidden className="flex">
                <Spinner size={16} className="text-(--text-muted)" />
              </span>
              {TEXT.opening}
            </div>
          ) : (
            <div
              role="status"
              className="flex max-w-80 flex-col items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-4 text-center"
            >
              <div className="text-sm font-bold text-(--text-primary)">{TEXT.stoppedTitle}</div>
              <div className="text-[12.5px] text-(--text-secondary)">{TEXT.stoppedBody}</div>
              <Button size="sm" loading={cover.busy} onClick={onStartAgain}>
                {TEXT.startAgain}
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
