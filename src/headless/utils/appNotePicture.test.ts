import { describe, expect, it } from 'vitest'
import { APP_NOTE_PICTURE_READABLE_PX } from './appNotesConstants'
import { appNotePictureFit, appNotePictureRoom } from './appNotePicture'

const ROW = { width: 64, height: 44 }

describe('appNotePictureFit, readable (a picture of an app or a page)', () => {
  it('covers the box with a small picture, as a whole, from the top-left', () => {
    expect(appNotePictureFit({ width: 120, height: 66 }, ROW, 'readable')).toEqual({
      left: 0,
      top: 0,
      width: 80,
      height: 44,
    })
  })

  it('shows a large picture’s top-left part at a readable scale, not the whole squashed', () => {
    const scale = ROW.width / APP_NOTE_PICTURE_READABLE_PX
    expect(appNotePictureFit({ width: 1600, height: 900 }, ROW, 'readable')).toEqual({
      left: 0,
      top: 0,
      width: 1600 * scale,
      height: 900 * scale,
    })
  })

  it('shows a tall picture’s top at the box’s width or a readable scale', () => {
    expect(appNotePictureFit({ width: 120, height: 3000 }, ROW, 'readable')).toEqual({
      left: 0,
      top: 0,
      width: 64,
      height: 1600,
    })
    const scale = ROW.width / APP_NOTE_PICTURE_READABLE_PX
    expect(appNotePictureFit({ width: 1000, height: 6000 }, ROW, 'readable')).toEqual({
      left: 0,
      top: 0,
      width: 1000 * scale,
      height: 6000 * scale,
    })
  })

  it('keeps the box’s own size for a picture with no size yet', () => {
    expect(appNotePictureFit({ width: 0, height: 0 }, ROW, 'readable')).toEqual({
      left: 0,
      top: 0,
      ...ROW,
    })
  })
})

describe('appNotePictureFit, whole (a crop, a frame or a page area of an attached file)', () => {
  it('scales a wide frame down whole, centred top to bottom', () => {
    expect(appNotePictureFit({ width: 720, height: 405 }, ROW, 'whole')).toEqual({
      left: 0,
      top: (44 - 36) / 2,
      width: 64,
      height: 36,
    })
  })

  it('scales a tall crop down whole, centred side to side', () => {
    expect(appNotePictureFit({ width: 200, height: 440 }, ROW, 'whole')).toEqual({
      left: (64 - 20) / 2,
      top: 0,
      width: 20,
      height: 44,
    })
  })

  it('grows a small crop to the box, whole', () => {
    expect(appNotePictureFit({ width: 32, height: 11 }, ROW, 'whole')).toEqual({
      left: 0,
      top: (44 - 22) / 2,
      width: 64,
      height: 22,
    })
  })

  it('keeps the box’s own size for a picture with no size yet', () => {
    expect(appNotePictureFit({ width: 0, height: 0 }, ROW, 'whole')).toEqual({
      left: 0,
      top: 0,
      ...ROW,
    })
  })
})

describe('appNotePictureRoom', () => {
  it('is the box inside its border on every side, where its picture is laid out', () => {
    expect(appNotePictureRoom({ width: 64, height: 44 }, 1)).toEqual({ width: 62, height: 42 })
    expect(appNotePictureRoom({ width: 52, height: 38 }, 0)).toEqual({ width: 52, height: 38 })
    expect(appNotePictureRoom({ width: 1, height: 1 }, 2)).toEqual({ width: 0, height: 0 })
  })
})
