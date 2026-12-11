import { useState } from 'react'
import { appNotePictureFit, appNotePictureRoom } from '../../../headless/utils/appNotePicture'
import { APP_NOTE_PICTURE_BORDER_PX } from '../../../headless/utils/appNotesConstants'
import type { AppNoteRow } from '../../../headless/utils/appNotesTypes'

export type AppNotePictureProps = {
  row: AppNoteRow
  /** The note's screenshot, when it has one and it could be read. */
  url?: string
  size?: 'row' | 'small'
}

const SIZE = { row: 'h-11 w-16', small: 'h-7 w-11' } as const

const ROOM = {
  row: appNotePictureRoom({ width: 64, height: 44 }, APP_NOTE_PICTURE_BORDER_PX),
  small: appNotePictureRoom({ width: 44, height: 28 }, APP_NOTE_PICTURE_BORDER_PX),
} as const

const UNSIZED = {
  readable: 'h-full w-full object-cover object-left-top',
  whole: 'h-full w-full object-contain',
} as const

/**
 * What a note points at: its screenshot, or the element's words, or an area's dashed outline. A
 * large or tall screenshot of an app shows its top-left part at a readable scale; a picture of an
 * attached file (a crop, a frame, a page area) shows whole, centred.
 */
export default function AppNotePicture({ row, url, size = 'row' }: AppNotePictureProps) {
  const [natural, setNatural] = useState<{ url: string; width: number; height: number } | null>(
    null,
  )
  const drawn =
    url && natural?.url === url ? appNotePictureFit(natural, ROOM[size], row.pictureFit) : null
  return (
    <span
      data-picture
      aria-hidden
      style={{ borderWidth: APP_NOTE_PICTURE_BORDER_PX }}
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
          className={drawn ? 'absolute max-w-none' : UNSIZED[row.pictureFit]}
          style={drawn ?? undefined}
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
