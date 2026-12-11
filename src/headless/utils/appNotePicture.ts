import { APP_NOTE_PICTURE_READABLE_PX } from './appNotesConstants'
import type { AppNotePictureDrawn, AppNotePictureFit } from './appNotesTypes'

type Size = { width: number; height: number }

/**
 * Where a note's picture is drawn in its thumbnail. `readable`: covering the box from its top-left,
 * never smaller than a readable scale, so a large or tall picture of an app shows its top-left part.
 * `whole`: scaled whole into the box and centred, so a crop or a frame of a file shows all of it.
 */
export function appNotePictureFit(
  picture: Size,
  box: Size,
  fit: AppNotePictureFit,
): AppNotePictureDrawn {
  if (picture.width <= 0 || picture.height <= 0) return { left: 0, top: 0, ...box }
  if (fit === 'whole') {
    const wide = box.width * picture.height <= box.height * picture.width
    const width = wide ? box.width : (picture.width * box.height) / picture.height
    const height = wide ? (picture.height * box.width) / picture.width : box.height
    return { left: (box.width - width) / 2, top: (box.height - height) / 2, width, height }
  }
  const scale = Math.max(
    box.width / picture.width,
    box.height / picture.height,
    box.width / APP_NOTE_PICTURE_READABLE_PX,
  )
  return { left: 0, top: 0, width: picture.width * scale, height: picture.height * scale }
}

/** The room inside a thumbnail's border on every side, where its picture is laid out. Pure. */
export function appNotePictureRoom(box: Size, border: number): Size {
  return {
    width: Math.max(0, box.width - 2 * border),
    height: Math.max(0, box.height - 2 * border),
  }
}
