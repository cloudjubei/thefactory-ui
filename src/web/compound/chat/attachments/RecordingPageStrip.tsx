import { RECORDING_PAGES_TEXT } from '../../../../headless/utils/recordingPagesConstants'
import type { RecordingPageBlock } from '../../../../headless/utils/recordingPagesTypes'

export type RecordingPageStripProps = {
  blocks: RecordingPageBlock[]
  /** Goes to the second a page was visited. */
  onSeek: (timeSec: number) => void
}

/**
 * Under a recording's scrubber: one block a page visited, as long as the visit, its name readable
 * on every device; the page showing now is bold. A block goes to where its visit began.
 */
export default function RecordingPageStrip({ blocks, onSeek }: RecordingPageStripProps) {
  if (!blocks.length) return null
  return (
    <div role="group" aria-label={RECORDING_PAGES_TEXT.strip} className="relative h-5 w-full">
      {blocks.map((block) => (
        <button
          key={block.key}
          type="button"
          title={block.title}
          aria-label={RECORDING_PAGES_TEXT.goTo(block.label)}
          aria-current={block.current || undefined}
          onClick={() => onSeek(block.startSec)}
          className={`absolute inset-y-0 overflow-hidden truncate border-r-2 border-black px-1.5 text-left text-[11px] focus:outline-none focus:ring-2 focus:ring-(--focus-ring) ${
            block.current
              ? 'bg-white/30 font-semibold text-white'
              : 'bg-white/10 text-white/80 hover:bg-white/20'
          }`}
          style={{ left: `${block.at * 100}%`, width: `${block.width * 100}%` }}
        >
          {block.label}
        </button>
      ))}
    </div>
  )
}
