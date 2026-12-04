import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  getConfig: () => ({ baseURL: 'http://backend' }),
  instance: { post: vi.fn() },
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { RawFileUploadError, sendRawFile } from './rawFileUpload'

const TEXT = { failed: 'Not sent.', noUriSender: 'Cannot send here.' }
const noSender = { apiBaseUrl: 'http://backend//', token: 't', sendFileFromUri: undefined }

beforeEach(() => {
  client.instance.post.mockReset().mockResolvedValue({ data: 'answer' })
})

describe('sendRawFile', () => {
  it('posts a web file as the raw body to the url given, reporting progress against its size', async () => {
    const onProgress = vi.fn()
    client.instance.post.mockImplementation(async (_url, _body, config) => {
      config.onUploadProgress({ loaded: 2, total: undefined })
      return { data: 'answer' }
    })
    const blob = new Blob(['xy'])
    expect(
      await sendRawFile(
        '/api/v1/x',
        { name: 'a', size: 2, blob },
        { ...noSender, onProgress },
        TEXT,
      ),
    ).toBe('answer')
    expect(client.instance.post.mock.calls[0]?.[0]).toBe('/api/v1/x')
    expect(onProgress).toHaveBeenCalledWith(2, 2)
  })

  it('answers a native file from its uri, against the base url without its trailing slashes', async () => {
    const sendFileFromUri = vi.fn().mockResolvedValue({ status: 201, body: '{"ok":1}' })
    expect(
      await sendRawFile(
        '/api/v1/x',
        { name: 'a', uri: 'file:///a' },
        { ...noSender, sendFileFromUri },
        TEXT,
      ),
    ).toEqual({ ok: 1 })
    expect(sendFileFromUri.mock.calls[0]?.[0].url).toBe('http://backend/api/v1/x')
  })

  it('says the backend’s reason, its own words for a blank one, and why a native app cannot send', async () => {
    const refusing = (body: string) => ({
      ...noSender,
      sendFileFromUri: vi.fn().mockResolvedValue({ status: 400, body }),
    })
    const file = { name: 'a', uri: 'file:///a' }
    await expect(
      sendRawFile('/x', file, refusing('{"error":" Nope. "}'), TEXT),
    ).rejects.toMatchObject({
      message: 'Nope.',
      status: 400,
    })
    await expect(sendRawFile('/x', file, refusing('{"error":" "}'), TEXT)).rejects.toMatchObject({
      message: 'Not sent.',
    })
    const unsent = sendRawFile('/x', file, noSender, TEXT)
    await expect(unsent).rejects.toBeInstanceOf(RawFileUploadError)
    await expect(unsent).rejects.toMatchObject({ message: 'Cannot send here.', status: 0 })
  })
})
