import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFileFrom, printFileFrom } from './fileBlob'

let made = 0
beforeEach(() => {
  made = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(new Blob(['%PDF']))),
  )
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:own-${++made}`)
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('fileBlob', () => {
  it('saves the app’s own copy under the file’s name and lets it go', async () => {
    vi.useFakeTimers()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await downloadFileFrom('https://backend/media?sig=1', 'spec.pdf')
    const link = click.mock.contexts[0] as HTMLAnchorElement
    expect(link.getAttribute('href')).toBe('blob:own-1')
    expect(link.download).toBe('spec.pdf')
    expect(link.isConnected).toBe(false)
    vi.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:own-1')
    vi.useRealTimers()
  })

  it('refuses a file the server would not give', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 403 })),
    )
    await expect(downloadFileFrom('https://backend/media', 'spec.pdf')).rejects.toThrow('403')
    await expect(printFileFrom('https://backend/media')).rejects.toThrow('403')
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('prints from one hidden frame, a new print replacing the last', async () => {
    await printFileFrom('https://backend/media?sig=1')
    await printFileFrom('https://backend/media?sig=2')
    const frames = document.querySelectorAll('iframe[data-print-frame]')
    expect(frames.length).toBe(1)
    expect(frames[0]!.getAttribute('src')).toBe('blob:own-2')
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:own-1')
  })
})
