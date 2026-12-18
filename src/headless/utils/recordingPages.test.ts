import { describe, expect, it } from 'vitest'
import type { ChatRecordingPageChange } from 'thefactory-tools/types'
import type { AppNote, AppNoteRow } from './appNotesTypes'
import {
  momentWithPage,
  notesPageEntries,
  recordingPageName,
  recordingPageStrip,
} from './recordingPages'

const PAGES: ChatRecordingPageChange[] = [
  { timeSec: 0, url: 'https://acme.com/', title: 'Home' },
  { timeSec: 31, url: 'https://acme.com/pricing', title: 'Pricing' },
  { timeSec: 80, url: 'https://acme.com/checkout' },
  { timeSec: 118, url: 'https://acme.com/pricing', title: '  ' },
]

const VIDEO = '.factory/attachments/chat/browser-recording.webm'

const momentNote = (
  id: string,
  timeSec: number,
  page?: { url: string; title?: string },
): AppNote => ({
  id,
  projectId: '',
  comment: `note ${id}`,
  targets: [{ kind: 'moment', timeSec, ...(page ? { page } : {}) }],
  source: { kind: 'attachment', file: VIDEO, media: 'video', title: 'Recording' },
  kind: 'mark',
})

const rowOf = (id: string, number: number): AppNoteRow => ({
  id,
  number,
  label: '',
  where: 'Mark',
  comment: '',
  agent: false,
  pictureText: '',
  pictureKind: 'moment',
  pictureFit: 'whole',
  showable: true,
})

describe('recordingPageName', () => {
  it('reads the page’s title, else its short address', () => {
    expect(recordingPageName(PAGES[1]!)).toBe('Pricing')
    expect(recordingPageName(PAGES[2]!)).toBe('acme.com/checkout')
    expect(recordingPageName(PAGES[3]!)).toBe('acme.com/pricing')
    expect(recordingPageName({ url: 'https://acme.com/' })).toBe('acme.com')
  })
})

describe('recordingPageStrip', () => {
  it('gives one block a page visited, as long as the visit, the one showing now current', () => {
    const strip = recordingPageStrip(PAGES, 134, 41)
    expect(strip.map((block) => block.label)).toEqual([
      'Home',
      'Pricing',
      'acme.com/checkout',
      'acme.com/pricing',
    ])
    expect(strip.map((block) => block.current)).toEqual([false, true, false, false])
    expect(strip[0]).toMatchObject({ startSec: 0, endSec: 31, at: 0 })
    expect(strip[1]!.at).toBeCloseTo(31 / 134)
    expect(strip[1]!.width).toBeCloseTo(49 / 134)
    expect(strip[3]).toMatchObject({ startSec: 118, endSec: 134 })
    expect(strip[1]!.title).toBe('Pricing · acme.com/pricing')
    expect(strip[2]!.title).toBe('acme.com/checkout')
    expect(new Set(strip.map((block) => block.key)).size).toBe(4)
  })

  it('is empty without pages or a length, and drops a visit past the end', () => {
    expect(recordingPageStrip([], 134, 0)).toEqual([])
    expect(recordingPageStrip(PAGES, 0, 0)).toEqual([])
    expect(recordingPageStrip(PAGES, 60, 59).map((block) => block.label)).toEqual([
      'Home',
      'Pricing',
    ])
  })

  it('starts the first block at the clip’s start when the first page came later', () => {
    const strip = recordingPageStrip([{ timeSec: 2, url: 'https://acme.com/a' }], 10, 0)
    expect(strip[0]).toMatchObject({ startSec: 0, at: 0, width: 1, current: true })
  })
})

describe('momentWithPage', () => {
  it('puts the page shown then on a moment', () => {
    expect(momentWithPage({ kind: 'moment', timeSec: 41 }, PAGES)).toEqual({
      kind: 'moment',
      timeSec: 41,
      page: { url: 'https://acme.com/pricing', title: 'Pricing' },
    })
  })

  it('leaves other targets, moments before any page, and files with no pages alone', () => {
    const area = {
      kind: 'area' as const,
      rect: { x: 0, y: 0, width: 1, height: 1, space: 'media-px' as const },
    }
    expect(momentWithPage(area, PAGES)).toBe(area)
    const early = { kind: 'moment' as const, timeSec: 1 }
    expect(momentWithPage(early, [{ timeSec: 5, url: 'https://acme.com/' }])).toBe(early)
    expect(momentWithPage(early, undefined)).toBe(early)
  })
})

describe('notesPageEntries', () => {
  it('lays each page visited as a line between the moments, in time order', () => {
    const notes = [momentNote('a', 41), momentNote('b', 92)]
    const entries = notesPageEntries([rowOf('a', 1), rowOf('b', 2)], notes, PAGES)
    expect(
      entries.map((entry) =>
        entry.kind === 'page' ? `${entry.time} ${entry.name}` : entry.row.id,
      ),
    ).toEqual([
      '0:00 Home',
      '0:31 Pricing',
      'a',
      '1:20 acme.com/checkout',
      'b',
      '1:58 acme.com/pricing',
    ])
    const first = entries[0]
    expect(first?.kind === 'page' ? first.address : '').toBe('acme.com')
  })

  it('keeps rows with no moment after the pages, and gives nothing without pages', () => {
    const lines = {
      ...momentNote('c', 0),
      targets: [{ kind: 'lines' as const, startLine: 1, endLine: 2 }],
    }
    const entries = notesPageEntries([rowOf('c', 1)], [lines], PAGES.slice(0, 1))
    expect(entries.map((entry) => entry.kind)).toEqual(['page', 'note'])
    expect(notesPageEntries([rowOf('c', 1)], [lines], [])).toEqual([])
  })
})
