import { APP_NOTE_PICTURE_READABLE_PX } from './appNotesConstants'

type Size = { width: number; height: number }

/**
 * The size a note's picture is drawn at in its thumbnail, anchored top-left: covering the box, and
 * never smaller than a readable scale, so a large or tall picture shows its top-left part.
 */
export function appNotePictureFit(picture: Size, box: Size): Size {
  if (picture.width <= 0 || picture.height <= 0) return box
  const scale = Math.max(
    box.width / picture.width,
    box.height / picture.height,
    box.width / APP_NOTE_PICTURE_READABLE_PX,
  )
  return { width: picture.width * scale, height: picture.height * scale }
}
