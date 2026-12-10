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
      thumbnail: { mediaType: 'image/png' },
    })
  })

  it('draws no thumbnail for a recording or a file of no known kind', () => {
    expect(ticketUpdateCardFile({ ...file, mediaType: 'video/webm' })).not.toHaveProperty(
      'thumbnail',
    )
    expect(ticketUpdateCardFile(file)).not.toHaveProperty('thumbnail')
  })
})
