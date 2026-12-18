import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppPageMark } from '../../../headless/utils/appNotesTypes'

export type AppPageNotesProps = {
  marks: readonly AppPageMark[]
  /** Numbers on the page: picked things keep a badge and an outline. */
  numbers: boolean
  linkedNoteId?: string | null
  flashNoteId?: string | null
  onLinkNote?: (id: string | null) => void
}

const PAD = 4

/**
 * Notes drawn over a page: an outline round each picked element or marked area and its numbered
 * badge, the agent's in the agent's colour. The note linked with a row stands out; a note just
 * shown flashes. Only the badges take the pointer.
 */
export default function AppPageNotes({
  marks,
  numbers,
  linkedNoteId,
  flashNoteId,
  onLinkNote,
}: AppPageNotesProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {marks.map((mark) => {
        const linked = linkedNoteId === mark.id
        const flashing = flashNoteId === mark.id
        if (!numbers && !linked && !flashing) return null
        const color = mark.dimmed
          ? 'var(--text-muted)'
          : mark.agent
            ? 'var(--status-running-bg)'
            : 'var(--accent-primary)'
        const box =
          mark.kind === 'element'
            ? {
                left: mark.box.x - PAD,
                top: mark.box.y - PAD,
                width: mark.box.width + PAD * 2,
                height: mark.box.height + PAD * 2,
              }
            : { left: mark.box.x, top: mark.box.y, width: mark.box.width, height: mark.box.height }
        return (
          <div
            key={mark.id}
            data-note-mark={mark.id}
            data-linked={linked || flashing}
            className={mark.dimmed && !linked && !flashing ? 'opacity-60' : undefined}
          >
            <div
              className={`absolute rounded-md ${mark.kind === 'area' ? 'border-dashed' : 'border-solid'} ${
                flashing ? 'animate-pulse' : ''
              }`}
              style={{
                ...box,
                borderWidth: linked || flashing ? 3 : 2,
                borderColor: color,
                background: `color-mix(in srgb, ${color} ${linked || flashing ? 12 : 4}%, transparent)`,
              }}
            />
            <span
              aria-label={
                mark.agent ? APP_NOTE_TEXT.agentNote(Number(mark.badge.slice(1))) : undefined
              }
              onMouseEnter={() => onLinkNote?.(mark.id)}
              onMouseLeave={() => onLinkNote?.(null)}
              className="pointer-events-auto absolute flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[12px] font-semibold text-white shadow-[0_0_0_2px_#fff]"
              style={{
                left: box.left + box.width - 11,
                top: box.top - 11,
                background: color,
              }}
            >
              {mark.badge}
            </span>
          </div>
        )
      })}
    </div>
  )
}
