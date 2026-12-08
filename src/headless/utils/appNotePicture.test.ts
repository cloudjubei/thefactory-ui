import { describe, expect, it } from 'vitest'
import { APP_NOTE_PICTURE_READABLE_PX } from './appNotesConstants'
import { appNotePictureFit } from './appNotePicture'

const ROW = { width: 64, height: 44 }

describe('appNotePictureFit', () => {
  it('covers the box with a small picture, as a whole', () => {
    expect(appNotePictureFit({ width: 120, height: 66 }, ROW)).toEqual({ width: 80, height: 44 })
  })

  it('shows a large picture’s top-left part at a readable scale, not the whole squashed', () => {
    const scale = ROW.width / APP_NOTE_PICTURE_READABLE_PX
    expect(appNotePictureFit({ width: 1600, height: 900 }, ROW)).toEqual({
      width: 1600 * scale,
      height: 900 * scale,
    })
  })

  it('shows a tall picture’s top at the box’s width or a readable scale', () => {
    expect(appNotePictureFit({ width: 120, height: 3000 }, ROW)).toEqual({
      width: 64,
      height: 1600,
    })
    const scale = ROW.width / APP_NOTE_PICTURE_READABLE_PX
    expect(appNotePictureFit({ width: 1000, height: 6000 }, ROW)).toEqual({
      width: 1000 * scale,
      height: 6000 * scale,
    })
  })

  it('keeps the box’s own size for a picture with no size yet', () => {
    expect(appNotePictureFit({ width: 0, height: 0 }, ROW)).toEqual(ROW)
  })
})
