import { useState } from 'react'
import { appNotePictureFit } from '../../../headless/utils/appNotePicture'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'

export type AppNotePictureProps = {
  row: AppNoteRow
  /** The note's screenshot, when it has one and it could be read. */
  url?: string
  size?: 'row' | 'small'
}

const SIZE = { row: 'h-11 w-16', small: 'h-7 w-11' } as const

const BOX = { row: { width: 64, height: 44 }, small: { width: 44, height: 28 } } as const

/**
 * What a note points at: its screenshot, or the element's words, or an area's dashed outline. A
 * large or tall screenshot shows its top-left part at a readable scale, not the whole squashed.
 */
export default function AppNotePicture({ row, url, size = 'row' }: AppNotePictureProps) {
  const [natural, setNatural] = useState<{ url: string; width: number; height: number } | null>(
    null,
  )
  const drawn = url && natural?.url === url ? appNotePictureFit(natural, BOX[size]) : null
  return (
    <span
      data-picture
      aria-hidden
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-(--border-subtle) bg-(--surface-muted) text-(--text-secondary) ${SIZE[size]}`}
    >
      {url ? (
        <img
          src={url}
          alt=""
          onLoad={(event) =>
            setNatural({
              url,
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })
          }
          className={drawn ? 'absolute max-w-none' : 'h-full w-full object-cover object-left-top'}
          style={drawn ? { left: 0, top: 0, width: drawn.width, height: drawn.height } : undefined}
        />
      ) : row.pictureKind === 'area' ? (
        <span className="block h-3/5 w-3/4 rounded-sm border-[1.5px] border-dashed border-(--accent-primary)" />
      ) : (
        <span
          className={`px-1 text-center leading-tight ${
            size === 'small' ? 'truncate text-[8px]' : 'line-clamp-2 text-[9px] break-words'
          }`}
        >
          {row.pictureText}
        </span>
      )}
    </span>
  )
}
