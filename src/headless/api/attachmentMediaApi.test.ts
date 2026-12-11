import { describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ createChatMediaUrl: vi.fn(), readChatDocumentText: vi.fn() }))
vi.mock('./generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./generated')>()),
  ...api,
}))

import { readChatAttachmentMedia, readChatDocumentTextOf } from './attachmentMediaApi'

describe('readChatAttachmentMedia', () => {
  it('asks for the file’s signed address in its chat', async () => {
    const media = {
      url: '/api/v1/chat-attachments/media?sig=1',
      expiresAt: 'x',
      pages: [{ width: 612, height: 792 }],
    }
    api.createChatMediaUrl.mockResolvedValue({ data: media })
    const context = { type: 'GENERAL' } as const
    expect(await readChatAttachmentMedia(context, 'a.pdf')).toBe(media)
    expect(api.createChatMediaUrl).toHaveBeenCalledWith({
      body: { context, path: 'a.pdf' },
      throwOnError: true,
    })
  })
})

describe('readChatDocumentTextOf', () => {
  it('asks for a PDF’s text and outline in its chat', async () => {
    const pages = [{ width: 612, height: 792, runs: [] }]
    const outline = [
      { title: 'Plans', level: 1, page: 2 },
      { title: 'Nowhere', level: 1, page: null },
    ]
    api.readChatDocumentText.mockResolvedValue({ data: { pages, outline } })
    const context = { type: 'GENERAL' } as const
    expect(await readChatDocumentTextOf(context, 'a.pdf')).toEqual({ pages, outline })
    expect(api.readChatDocumentText).toHaveBeenCalledWith({
      body: { context, path: 'a.pdf' },
      throwOnError: true,
    })
  })
})
