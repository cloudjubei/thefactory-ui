import type { MouseEvent } from 'react'
import {
  REPORT_ISSUE_CHROME_ATTRIBUTE,
  REPORT_ISSUE_TEXT,
} from '../../../headless/utils/reportIssueConstants'
import { reportIssueOpenLabel } from '../../../headless/utils/reportIssue'
import type { AppPointing } from '../../../headless/utils/appNotesTypes'
import { Button } from '../../primitives/Button'
import AppPointingBar from '../chat/AppPointingBar'
import RecordButton from './RecordButton'

export type ReportIssueBarProps = {
  /** Pick / Mark / Capture over Overseer itself, from `useAppPointing`. */
  pointing: AppPointing
  /** `Overseer · TheFactory UI · Home`. */
  where: string
  noteCount: number
  /** Record: ask for the screen inside this click. */
  onRecord: (event: MouseEvent<HTMLButtonElement>) => void
  /** Open in Assistant with the notes alone. */
  onOpen: () => void
  /**
   * Record was refused and the desktop may not record the screen: a short fix-it that opens the
   * setting. Record stays on, to try again once it is allowed.
   */
  onOpenScreenSettings?: () => void
  /** Why the last Record or Open failed. */
  error?: string | null
  /** The screen is being asked for, or the chat opened. */
  busy?: boolean
}

/**
 * Report mode's bar, docked over Overseer and pushing it down: the pointing bar people already
 * know, saying Reporting an issue and where, with Pick / Mark / Capture over Overseer itself, a
 * red-outlined Record and Open in Assistant with the
 * notes so far. The bar is marked for the desktop's window capture, so Record and Capture may take
 * the window from their click. When Record was refused and the desktop may not record the screen,
 * it says so, with Open settings.
 */
export default function ReportIssueBar({
  pointing,
  where,
  noteCount,
  onRecord,
  onOpen,
  onOpenScreenSettings,
  error,
  busy = false,
}: ReportIssueBarProps) {
  const notice = onOpenScreenSettings ? (
    <>
      <span className="truncate text-[12px] text-(--color-red-700)">
        {REPORT_ISSUE_TEXT.screenOff}
      </span>
      <Button variant="secondary" size="sm" onClick={onOpenScreenSettings} className="shrink-0">
        {REPORT_ISSUE_TEXT.openSettings}
      </Button>
    </>
  ) : error ? (
    <span role="alert" className="truncate text-[12px] text-(--color-red-700)">
      {error}
    </span>
  ) : null
  return (
    <div data-window-capture {...{ [REPORT_ISSUE_CHROME_ATTRIBUTE]: '' }}>
      <AppPointingBar
        pointing={pointing}
        heading={REPORT_ISSUE_TEXT.heading}
        where={where}
        modes={['pick', 'mark', 'capture']}
        placement="top"
        closeLabel={REPORT_ISSUE_TEXT.closeLabel}
        actions={
          <span className="inline-flex shrink-0">
            <RecordButton
              label={REPORT_ISSUE_TEXT.record}
              title={REPORT_ISSUE_TEXT.recordLabel}
              disabled={busy}
              onClick={onRecord}
            />
          </span>
        }
        notice={notice}
        trailing={
          <Button size="sm" onClick={onOpen} disabled={busy} className="shrink-0">
            {reportIssueOpenLabel(noteCount)}
          </Button>
        }
      />
    </div>
  )
}
