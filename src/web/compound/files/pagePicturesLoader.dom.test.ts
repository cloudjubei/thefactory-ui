import { afterEach, describe, expect, it, vi } from 'vitest'
import { pagePicturesLoader } from './pagePicturesLoader'

const SIZES = [
  { width: 612, height: 792 },
  { width: 792, height: 612 },
]

class LoadingImage {
  static made: LoadingImage[] = []
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''
  constructor() {
    LoadingImage.made.push(this)
  }
}

afterEach(() => {
  LoadingImage.made = []
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('pagePicturesLoader', () => {
  it('reads a PDF as its backend page pictures: sizes, no text, no outline, no links', async () => {
    const document = await pagePicturesLoader(SIZES)('https://backend/media?sig=1')
    expect(await document.model.pageSizes()).toEqual(SIZES)
    expect(await document.model.textRuns(1)).toEqual([])
    expect(await document.model.outline()).toEqual([])
    expect(await document.model.links(2)).toEqual([])
    expect(() => document.destroy()).not.toThrow()
  })

  it('draws a page from its picture, sized at the scale and turned', async () => {
    vi.stubGlobal('Image', LoadingImage)
    const drawImage = vi.fn()
    const context = { translate: vi.fn(), rotate: vi.fn(), drawImage, setTransform: vi.fn() }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never)
    const canvas = document.createElement('canvas')
    const document_ = await pagePicturesLoader(SIZES)('https://backend/media?sig=1')
    const drawn = document_.render(2, canvas, 0.5, 90)
    const picture = LoadingImage.made[0]!
    expect(picture.src).toBe('https://backend/media?sig=1&page=2')
    picture.onload?.()
    await drawn
    expect([canvas.width, canvas.height]).toEqual([306, 396])
    expect(context.rotate).toHaveBeenCalledWith(Math.PI / 2)
    expect(drawImage).toHaveBeenCalledWith(picture, 0, 0, 396, 306)
  })

  it('fails a page whose picture does not load', async () => {
    vi.stubGlobal('Image', LoadingImage)
    const canvas = document.createElement('canvas')
    const drawn = (await pagePicturesLoader(SIZES)('https://backend/media')).render(1, canvas, 1, 0)
    LoadingImage.made[0]!.onerror?.()
    await expect(drawn).rejects.toThrow()
  })
})
