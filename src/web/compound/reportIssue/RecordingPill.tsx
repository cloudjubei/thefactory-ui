import {
  REPORT_ISSUE_CHROME_ATTRIBUTE,
  REPORT_ISSUE_TEXT,
} from '../../../headless/utils/reportIssueConstants'
import type { RecordingPillView } from '../../../headless/utils/reportIssueTypes'
import { IconFlag } from '../../icons'

export type RecordingPillProps = {
  view: RecordingPillView
  /** `Marked 0:41 · add a note when you review`, for a moment after a mark. */
  toast?: string | null
  /** Mark this moment, while reporting an issue; left out where a moment is marked later. */
  onMark?: () => void
  onStop: () => void
  /** Drawn where it sits in a scene instead of over the window. */
  inline?: boolean
}

/**
 * While the clip runs: a dark pill at the top centre with a red dot, the time run "of 5:00" over a
 * thin progress line (amber and counting down near the cap), Mark this moment where it is offered,
 * and a white Stop.
 * A mark says so under it for a moment.
 */
export default function RecordingPill({
  view,
  toast,
  onMark,
  onStop,
  inline = false,
}: RecordingPillProps) {
  const capColor = view.warn ? 'var(--color-gold-400)' : 'rgb(255 255 255 / 0.75)'
  return (
    <div
      {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}
      className={`${inline ? 'relative' : 'fixed left-1/2 top-3.5 z-[1002] -translate-x-1/2'} flex flex-col items-center gap-1.5`}
    >
      <div
        role="status"
        aria-label={REPORT_ISSUE_TEXT.recordingLabel}
        className="flex items-center gap-2.5 rounded-full bg-[#111827] py-1.5 pl-3.5 pr-1.5 text-white shadow-(--shadow-2)"
      >
        <span
          aria-hidden
          className="size-2.5 shrink-0 animate-pulse rounded-full bg-(--color-red-500) shadow-[0_0_0_3px_rgb(239_68_68/0.3)]"
        />
        <span className="text-sm font-semibold tabular-nums">{view.elapsed}</span>
        <span className="inline-flex w-[90px] flex-col gap-[3px]">
          <span className="whitespace-nowrap text-[11px]" style={{ color: capColor }}>
            {view.cap}
          </span>
          <span className="block h-[3px] rounded-sm bg-white/20">
            <span
              className="block h-[3px] rounded-sm"
              style={{ width: `${Math.round(view.progress * 100)}%`, background: capColor }}
            />
          </span>
        </span>
        {onMark ? (
          <button
            type="button"
            onClick={onMark}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[13px] font-semibold text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
          >
            <IconFlag className="size-3.5" />
            {REPORT_ISSUE_TEXT.markMoment}
          </button>
        ) : null}
        <button
          type="button"
          aria-label={REPORT_ISSUE_TEXT.stopLabel}
          onClick={onStop}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-semibold text-(--color-red-700) hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
        >
          <span aria-hidden className="inline-block size-2.5 rounded-[2px] bg-(--color-red-600)" />
          {REPORT_ISSUE_TEXT.stop}
        </button>
      </div>
      {toast ? (
        <div
          aria-live="polite"
          className="rounded-lg border border-(--border-default) bg-(--surface-raised) px-2.5 py-1 text-[12px] text-(--text-secondary) shadow-(--shadow-1)"
        >
          {toast}
        </div>
      ) : null}
    </div>
  )
}
