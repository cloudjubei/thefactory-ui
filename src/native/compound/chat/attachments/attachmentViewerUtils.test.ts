import { describe, expect, it } from 'vitest'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import {
  attachmentContainSize,
  attachmentLineShown,
  attachmentLinesInView,
  attachmentOutlineNoteCounts,
  attachmentTickLabel,
  attachmentTurnedSize,
} from './attachmentViewerUtils'

const area = (id: string, page: number, author?: 'agent'): AppNote => ({
  id,
  projectId: '',
  comment: '',
  targets: [{ kind: 'area', page, rect: { x: 0, y: 0, width: 1, height: 1, space: 'page-pt' } }],
  source: { kind: 'attachment', file: 'a.pdf', media: 'document', title: 'a.pdf' },
  ...(author ? { author } : {}),
})

describe('attachmentContainSize', () => {
  it('fits the shape inside the room and never draws larger than it is', () => {
    expect(
      attachmentContainSize({ width: 300, height: 600 }, { width: 1280, height: 800 }),
    ).toEqual({ width: 300, height: 187.5 })
    expect(
      attachmentContainSize({ width: 300, height: 100 }, { width: 1280, height: 800 }),
    ).toEqual({ width: 160, height: 100 })
    expect(attachmentContainSize({ width: 900, height: 900 }, { width: 200, height: 100 })).toEqual(
      { width: 200, height: 100 },
    )
  })

  it('draws nothing before either size is known', () => {
    expect(attachmentContainSize({ width: 0, height: 10 }, { width: 5, height: 5 })).toEqual({
      width: 0,
      height: 0,
    })
    expect(attachmentContainSize({ width: 10, height: 10 }, { width: 0, height: 5 })).toEqual({
      width: 0,
      height: 0,
    })
  })
})

describe('attachmentTurnedSize', () => {
  it('swaps the sides on a quarter or three quarters, keeps them on a half', () => {
    const size = { width: 612, height: 792 }
    expect(attachmentTurnedSize(size, 0)).toEqual(size)
    expect(attachmentTurnedSize(size, 180)).toEqual(size)
    expect(attachmentTurnedSize(size, 90)).toEqual({ width: 792, height: 612 })
    expect(attachmentTurnedSize(size, 270)).toEqual({ width: 792, height: 612 })
  })
})

describe('attachmentLinesInView', () => {
  it('gives the first and last line in view', () => {
    expect(attachmentLinesInView(0, 200, 20, 100)).toEqual({ from: 1, to: 10 })
    expect(attachmentLinesInView(210, 200, 20, 100)).toEqual({ from: 11, to: 21 })
  })

  it('stays within the document', () => {
    expect(attachmentLinesInView(0, 800, 20, 14)).toEqual({ from: 1, to: 14 })
    expect(attachmentLinesInView(5000, 200, 20, 14)).toEqual({ from: 14, to: 14 })
    expect(attachmentLinesInView(0, 200, 20, 0)).toEqual({ from: 1, to: 1 })
  })
})

describe('attachmentOutlineNoteCounts', () => {
  const lines = (id: string, startLine: number): AppNote => ({
    id,
    projectId: '',
    comment: '',
    targets: [{ kind: 'lines', startLine, endLine: startLine }],
    source: { kind: 'attachment', file: 'a.md', media: 'document', title: 'a.md' },
  })

  it('counts the notes starting under each heading, none above the first', () => {
    const outline = [
      { text: 'Pricing notes', level: 1, line: 1 },
      { text: 'Plans', level: 2, line: 5 },
      { text: 'Checkout', level: 2, line: 15 },
    ]
    const notes = [lines('a', 9), lines('b', 17), lines('c', 5), lines('d', 3)]
    expect(attachmentOutlineNoteCounts(outline, notes).map((entry) => entry.notes)).toEqual([
      1, 2, 1,
    ])
    expect(attachmentOutlineNoteCounts(outline.slice(1), [lines('x', 2)])).toEqual([
      { text: 'Plans', level: 2, line: 5, notes: 0 },
      { text: 'Checkout', level: 2, line: 15, notes: 0 },
    ])
  })

  it('leaves out notes that are not on lines', () => {
    const area: AppNote = { ...lines('p', 1), targets: areaTarget() }
    expect(attachmentOutlineNoteCounts([{ text: 'A', level: 1, line: 1 }], [area])[0]!.notes).toBe(
      0,
    )
  })
})

function areaTarget(): AppNote['targets'] {
  return [{ kind: 'area', page: 1, rect: { x: 0, y: 0, width: 1, height: 1, space: 'page-pt' } }]
}

describe('attachmentLineShown', () => {
  it('keeps the indent as spaces that never collapse, a tab as two', () => {
    expect(attachmentLineShown('  return x')).toBe('\u00a0\u00a0return x')
    expect(attachmentLineShown('\t\tx = 1')).toBe('\u00a0'.repeat(4) + 'x = 1')
    expect(attachmentLineShown('a  b')).toBe('a  b')
    expect(attachmentLineShown('')).toBe('')
  })
})

describe('attachmentTickLabel', () => {
  const drawn = [
    { note: area('m', 1), badge: '2', agent: false },
    { note: area('a', 1, 'agent'), badge: '1', agent: true },
  ]
  it('names a tick by its note’s badge, the agent’s as the agent’s', () => {
    expect(attachmentTickLabel(drawn, 'm')).toBe('Show note 2')
    expect(attachmentTickLabel(drawn, 'a')).toBe('Show agent note 1')
  })

  it('falls back to showing it on the page for a note not drawn', () => {
    expect(attachmentTickLabel(drawn, 'gone')).toBe('Show it on the page')
  })
})
