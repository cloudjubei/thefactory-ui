import { describe, expect, it } from 'vitest'

import { ticketUpdateCardFile } from './ticketUpdateFile'

describe('ticketUpdateCardFile', () => {
  const file = {
    name: 'after.png',
    projectId: 'web',
    evidenceId: 'ev-1',
    downloadPath: '/projects/web/review-evidence/ev-1/content?download=true',
  }

  it('names the file and links the filed item to open, a picture with its thumbnail', () => {
    expect(ticketUpdateCardFile({ ...file, mediaType: 'image/png' })).toEqual({
      key: 'ev-1',
      name: 'after.png',
      projectId: 'web',
      evidenceId: 'ev-1',
      link: { kind: 'evidence', projectId: 'web', evidenceId: 'ev-1' },
      kind: 'image',
      thumbnail: { mediaType: 'image/png' },
    })
  })

  it('shows a recording as one, with no thumbnail', () => {
    const card = ticketUpdateCardFile({ ...file, mediaType: 'video/webm' })
    expect(card.kind).toBe('video')
    expect(card).not.toHaveProperty('thumbnail')
  })

  it('shows a file of any other kind, or of none, as a file', () => {
    expect(ticketUpdateCardFile({ ...file, mediaType: 'text/markdown' }).kind).toBe('file')
    expect(ticketUpdateCardFile(file).kind).toBe('file')
    expect(ticketUpdateCardFile(file)).not.toHaveProperty('thumbnail')
  })
})
