import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { saveAppFile } from './saveAppFile'

const made: Blob[] = []
const clicked: { href: string | null; download: string }[] = []

beforeEach(() => {
  made.length = 0
  clicked.length = 0
  vi.spyOn(URL, 'createObjectURL').mockImplementation(
    (blob) => `blob:own-${made.push(blob as Blob)}`,
  )
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push({ href: this.getAttribute('href'), download: this.download })
  })
})
afterEach(() => vi.restoreAllMocks())

describe('saveAppFile', () => {
  it('downloads the exact bytes of base64 text under its name', async () => {
    const file = { name: 'Route (2).bin', mediaType: 'application/x-route', base64: 'AP+ACg==' }
    expect(await saveAppFile(file)).toBe(true)
    expect(clicked).toEqual([{ href: 'blob:own-1', download: 'Route (2).bin' }])
    expect(made[0]!.type).toBe('application/x-route')
    expect([...new Uint8Array(await made[0]!.arrayBuffer())]).toEqual([0, 255, 128, 10])
    expect(document.querySelector('a')).toBeNull()
  })

  it('downloads a kept file’s bytes as they were read', async () => {
    const blob = new Blob(['<gpx/>'], { type: 'application/gpx+xml' })
    expect(await saveAppFile({ name: 'a.gpx', mediaType: blob.type, blob })).toBe(true)
    expect(made).toEqual([blob])
    expect(made[0]).toBe(blob)
  })

  it('downloads an empty file', async () => {
    await saveAppFile({ name: 'empty.txt', mediaType: 'text/plain', base64: '' })
    expect(made[0]!.size).toBe(0)
  })
})
