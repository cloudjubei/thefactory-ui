import {
  CODE_REVIEW_LEFT_OPEN_TEXT,
  type CodeReviewLeftOpen as LeftOpenView,
} from '../../../../headless'
import { IconFile } from '../../../icons'
import Markdown from '../../Markdown'
import SignoffSection from './SignoffSection'

export type CodeReviewLeftOpenProps = {
  /** What the review left open; nothing is drawn when it left nothing. */
  left: LeftOpenView | undefined
}

/**
 * The files a code review never read and the tests it left unexplained, as the
 * review's first section, so an approval is never read as "all of it was read".
 */
export default function CodeReviewLeftOpen({ left }: CodeReviewLeftOpenProps) {
  if (!left) return null
  return (
    <SignoffSection
      title={CODE_REVIEW_LEFT_OPEN_TEXT.title}
      summary={left.summary}
      defaultOpen
      attention
    >
      <div className="flex flex-col gap-3 rounded-lg border border-(--border-subtle) px-3.5 py-3">
        {left.groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-wide text-(--status-working-soft-fg)">
              {group.title}
            </span>
            {group.rows.map((row) => (
              <div key={row.key} className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {row.file ? (
                  <span className="inline-flex min-h-6 max-w-full items-center gap-1.5 rounded-md border border-(--border-subtle) bg-(--surface-sunken) px-2 py-0.5 font-mono text-[12px] text-(--text-primary)">
                    <IconFile className="size-3 shrink-0 text-(--text-secondary)" />
                    <span className="[overflow-wrap:anywhere]">{row.file}</span>
                  </span>
                ) : null}
                <span className="text-[12.5px] text-(--text-secondary)">
                  <Markdown text={row.text} inline />
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </SignoffSection>
  )
}
