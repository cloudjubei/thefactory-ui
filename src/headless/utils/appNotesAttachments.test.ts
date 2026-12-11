import { describe, expect, it } from 'vitest'
import {
  appNoteRect,
  appNoteRows,
  appNoteShowPage,
  appNoteSourceAddress,
  appNotesOf,
  appNoteTargetBox,
  appNoteTargetText,
  chatAppNotesOf,
  withAppNote,
} from './appNotes'
import type { AppNote, AppNoteAttachmentSource, AppNoteTarget } from './appNotesTypes'

const PDF: AppNoteAttachmentSource = {
  kind: 'attachment',
  file: '.factory/attachments/c/0a1b2c-pricing-spec.pdf',
  media: 'document',
  title: 'pricing-spec.pdf',
}
const VIDEO: AppNoteAttachmentSource = {
  kind: 'attachment',
  file: '.factory/attachments/c/signup-run.mp4',
  media: 'video',
}
const CODE: AppNoteAttachmentSource = {
  kind: 'attachment',
  file: '.factory/attachments/c/annual.ts',
  media: 'document',
  title: 'annual.ts',
}

const on = (id: string, source: AppNoteAttachmentSource, ...targets: AppNoteTarget[]): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets,
  source,
})

const pageArea: AppNoteTarget = {
  kind: 'area',
  page: 2,
  rect: { x: 10, y: 20, width: 100, height: 40, space: 'page-pt' },
}
const moment: AppNoteTarget = { kind: 'moment', timeSec: 13 }
const lines: AppNoteTarget = {
  kind: 'lines',
  startLine: 10,
  endLine: 14,
  quote: 'export function annualSeatPrice() {\n  return 12\n}',
}

describe('notes on attached files', () => {
  it('rows a note on each kind of file with the tools labels, its picture kind and its file', () => {
    const rows = appNoteRows([
      on('p', PDF, pageArea),
      on('v', VIDEO, moment),
      on('c', CODE, lines),
      on(
        'i',
        { kind: 'attachment', file: 'a/shot.png', media: 'image' },
        {
          kind: 'area',
          rect: { x: 1, y: 1, width: 5, height: 5, space: 'media-px' },
        },
      ),
    ])
    expect(
      rows.map((row) => [row.number, row.label, row.where, row.pictureKind, row.file]),
    ).toEqual([
      [1, 'Page 2, area', 'Mark · pricing-spec.pdf', 'page', PDF.file],
      [2, '0:13', 'Mark · signup-run.mp4', 'moment', VIDEO.file],
      [3, 'Lines 10–14', 'Mark · annual.ts', 'lines', CODE.file],
      [4, 'Area', 'Mark · shot.png', 'area', 'a/shot.png'],
    ])
    expect(rows.every((row) => row.showable)).toBe(true)
  })

  it('quotes a lines note’s selection, else its first line, as its picture text', () => {
    expect(appNoteTargetText(lines)).toBe('export function annualSeatPrice() {')
    expect(appNoteTargetText({ ...lines, selection: 'annualSeatPrice' })).toBe('annualSeatPrice')
    expect(appNoteTargetText(moment)).toBe('')
  })

  it('opens a note on a file at its place', () => {
    expect(appNoteShowPage(on('p', PDF, pageArea))).toEqual({
      kind: 'attachment',
      projectId: '',
      file: PDF.file,
      media: 'document',
      title: 'pricing-spec.pdf',
      page: 2,
    })
    expect(appNoteShowPage(on('v', VIDEO, moment))).toEqual({
      kind: 'attachment',
      projectId: '',
      file: VIDEO.file,
      media: 'video',
      title: 'signup-run.mp4',
      timeSec: 13,
    })
    expect(appNoteShowPage(on('c', CODE, lines))).toMatchObject({ line: 10 })
  })

  it('places a moment’s area but never lines', () => {
    expect(
      appNoteRect(
        on('v', VIDEO, {
          kind: 'moment',
          timeSec: 1,
          rect: { x: 1, y: 2, width: 3, height: 4, space: 'media-px' },
        }),
      ),
    ).toEqual({ x: 1, y: 2, width: 3, height: 4 })
    expect(appNoteRect(on('c', CODE, lines))).toBeNull()
  })

  it('makes a note on a file through the shared helper', () => {
    const [note] = withAppNote([], {
      projectId: '',
      target: moment,
      comment: 'Spinner never stops',
      source: VIDEO,
    })
    expect(note).toMatchObject({
      projectId: '',
      comment: 'Spinner never stops',
      targets: [moment],
      source: VIDEO,
      kind: 'mark',
    })
  })

  it('makes a Pick on lines a Mark, since a pick is of elements', () => {
    const [note] = withAppNote([], {
      projectId: '',
      target: lines,
      comment: '',
      source: CODE,
      kind: 'pick',
    })
    expect(note?.kind).toBe('mark')
  })

  it('reads stored notes on files back, with no project, and drops ones that are not notes', () => {
    const stored = [
      on('p', PDF, pageArea),
      on('v', VIDEO, moment),
      on('c', CODE, lines),
      on('bad-page', PDF, {
        kind: 'area',
        rect: { x: 0, y: 0, width: 1, height: 1, space: 'page-pt' },
      }),
      { ...on('bad-media', VIDEO, moment), source: { ...VIDEO, media: 'image' } },
      { ...on('data', PDF, pageArea), screenshotFile: 'data:image/png;base64,x' },
    ]
    expect(appNotesOf(stored).map((note) => note.id)).toEqual(['p', 'v', 'c'])
  })

  it('gathers every note of a chat’s messages, the person’s and the agent’s, in order', () => {
    const agent = { ...on('a', PDF, pageArea), author: 'agent' as const }
    expect(
      chatAppNotesOf([
        { role: 'user', content: '', appNotes: [on('p', PDF, pageArea)] },
        { role: 'assistant', content: '' },
        { role: 'assistant', content: '', appNotes: [agent] },
      ]).map((note) => note.id),
    ).toEqual(['p', 'a'])
  })
})

describe('appNoteTargetBox and appNoteSourceAddress', () => {
  it('gives a target’s box where it has one', () => {
    const box = { x: 1, y: 2, width: 3, height: 4 }
    expect(appNoteTargetBox({ kind: 'area', rect: { ...box, space: 'app-viewport' } })).toEqual(box)
    expect(
      appNoteTargetBox({ kind: 'moment', timeSec: 1, rect: { ...box, space: 'media-px' } }),
    ).toEqual(box)
    expect(appNoteTargetBox({ kind: 'moment', timeSec: 1 })).toBeNull()
    expect(appNoteTargetBox(lines)).toBeNull()
  })

  it('gives a page’s address and nothing for Overseer or a file', () => {
    expect(appNoteSourceAddress({ kind: 'website', url: 'https://a.dev/' })).toBe('https://a.dev/')
    expect(appNoteSourceAddress({ kind: 'app' })).toBe('')
    expect(
      appNoteSourceAddress({ kind: 'overseer', path: '/', title: 'Home' } as AppNote['source']),
    ).toBe('')
    expect(appNoteSourceAddress(PDF)).toBe('')
  })
})
