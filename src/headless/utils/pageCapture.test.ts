import { describe, expect, it } from 'vitest'
import { framePicture, inwardCrop } from './pageCapture'

const metadata = {
  deviceWidth: 1280,
  deviceHeight: 800,
  pageScaleFactor: 1,
  offsetTop: 0,
  scrollOffsetX: 0,
  scrollOffsetY: 0,
}

describe('framePicture', () => {
  it('reads the frame’s bytes, their type and the page’s size', () => {
    expect(framePicture({ data: '/9j/abc', metadata })).toEqual({
      type: 'image/jpeg',
      base64: '/9j/abc',
      viewport: { width: 1280, height: 800 },
    })
    expect(framePicture({ data: 'iVBORxyz', metadata })?.type).toBe('image/png')
  })

  it('has none without a frame, its bytes or a page size', () => {
    expect(framePicture(null)).toBeNull()
    expect(framePicture({ data: '', metadata })).toBeNull()
    expect(framePicture({ data: '/9j/', metadata: { ...metadata, deviceWidth: 0 } })).toBeNull()
    expect(
      framePicture({ data: '/9j/', metadata: { ...metadata, deviceHeight: Number.NaN } }),
    ).toBeNull()
  })
})

describe('inwardCrop', () => {
  const image = { width: 100, height: 50 }

  it('rounds a crop inward to whole pixels, never taking one outside it', () => {
    expect(inwardCrop({ x: 1.2, y: 2.5, width: 10.6, height: 5 }, image)).toEqual({
      x: 2,
      y: 3,
      width: 9,
      height: 4,
    })
    expect(inwardCrop({ x: 0, y: 0, width: 100, height: 50 }, image)).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 50,
    })
  })

  it('has none when nothing is left or the crop leaves the picture', () => {
    expect(inwardCrop({ x: 1.5, y: 0, width: 0.6, height: 10 }, image)).toBeNull()
    expect(inwardCrop({ x: -1, y: 0, width: 10, height: 10 }, image)).toBeNull()
    expect(inwardCrop({ x: 95, y: 0, width: 10, height: 10 }, image)).toBeNull()
    expect(inwardCrop({ x: 0, y: 45, width: 10, height: 10 }, image)).toBeNull()
    expect(inwardCrop({ x: Number.NaN, y: 0, width: 10, height: 10 }, image)).toBeNull()
  })
})
