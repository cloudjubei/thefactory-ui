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
      mediaType: 'image/png',
      thumbnail: { mediaType: 'image/png' },
    })
  })

  it('shows a recording as one, with no thumbnail', () => {
    const card = ticketUpdateCardFile({ ...file, mediaType: 'video/webm' })
    expect(card.kind).toBe('video')
    expect(card).not.toHaveProperty('thumbnail')
  })

  it('tells a sound, a PDF and words apart, by media type or else by name', () => {
    expect(ticketUpdateCardFile({ ...file, mediaType: 'audio/mpeg' }).kind).toBe('audio')
    expect(ticketUpdateCardFile({ ...file, mediaType: 'application/pdf' }).kind).toBe('pdf')
    expect(ticketUpdateCardFile({ ...file, name: 'Report.PDF' }).kind).toBe('pdf')
    expect(ticketUpdateCardFile({ ...file, mediaType: 'text/markdown' }).kind).toBe('text')
    expect(ticketUpdateCardFile({ ...file, name: 'notes.md' }).kind).toBe('text')
    expect(ticketUpdateCardFile({ ...file, name: 'voice.m4a' }).kind).toBe('audio')
  })

  it('keeps its media type for its file-type icon, and shows anything else as a file', () => {
    expect(ticketUpdateCardFile({ ...file, mediaType: 'audio/mpeg' }).mediaType).toBe('audio/mpeg')
    expect(ticketUpdateCardFile({ ...file, name: 'figures.xlsx' }).kind).toBe('file')
    expect(ticketUpdateCardFile({ ...file, name: 'figures.xlsx' })).not.toHaveProperty('mediaType')
    expect(ticketUpdateCardFile({ ...file, name: 'figures.xlsx' })).not.toHaveProperty('thumbnail')
  })
})
