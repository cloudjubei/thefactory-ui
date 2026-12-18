import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import { attachmentFileNotes, attachmentPointingAdapter } from './attachmentPointing'
import {
  attachmentActivityTarget,
  attachmentDrawnNotes,
  attachmentMarksOf,
} from './attachmentViewerMarks'

const FILE = 'a/0a1b2d-spec.pdf'
const source = { kind: 'attachment' as const, file: FILE, media: 'document' as const }
const rect = (x: number, y: number, width: number, height: number) => ({
  x,
  y,
  width,
  height,
  space: 'page-pt' as const,
})
const note = (id: string, page: number, agent = false): AppNote => ({
  id,
  projectId: '',
  comment: id,
  targets: [{ kind: 'area', page, rect: rect(10, 20, 30, 40) }],
  source,
  kind: 'mark',
  ...(agent ? { author: 'agent' as const } : {}),
})
const SHOWN = { drawnWidth: 200, drawnHeight: 400, naturalWidth: 100, naturalHeight: 200 }

describe('attachmentMarksOf', () => {
  it('draws the notes at the place shown, with the badge each row reads', () => {
    const composer = [note('a', 1), note('b', 2)]
    const notes = attachmentFileNotes(composer, [[note('c', 1, true)]], FILE)
    const marks = attachmentMarksOf(notes, attachmentPointingAdapter('pages'), { page: 1 }, SHOWN)
    expect(marks).toEqual([
      {
        id: 'a',
        badge: '1',
        agent: false,
        kind: 'area',
        box: { x: 20, y: 40, width: 60, height: 80 },
      },
      {
        id: 'c',
        badge: '1',
        agent: true,
        kind: 'area',
        box: { x: 20, y: 40, width: 60, height: 80 },
      },
    ])
  })

  it('draws the notes already sent dimmed, after the new ones, with their messages’ numbers', () => {
    const notes = {
      ...attachmentFileNotes([note('a', 1)], [], FILE),
      earlier: {
        rows: [
          {
            id: 'earlier:m0:a',
            number: 2,
            label: '',
            where: '',
            comment: '',
            agent: false,
            pictureText: '',
            pictureKind: 'page' as const,
            pictureFit: 'whole' as const,
            showable: true,
          },
        ],
        drawn: [{ ...note('a', 1), id: 'earlier:m0:a' }],
      },
    }
    const marks = attachmentMarksOf(notes, attachmentPointingAdapter('pages'), { page: 1 }, SHOWN)
    expect(marks.map((mark) => [mark.id, mark.badge, !!mark.dimmed])).toEqual([
      ['a', '1', false],
      ['earlier:m0:a', '2', true],
    ])
    expect(attachmentDrawnNotes(notes).map((one) => one.id)).toEqual(['a', 'earlier:m0:a'])
  })

  it('outlines a picked element as an element', () => {
    const element: AppNote = {
      ...note('e', 1),
      source: { kind: 'attachment', file: FILE, media: 'html' },
      targets: [
        {
          kind: 'element',
          selector: 'b',
          outerHtml: '<b>x</b>',
          rect: { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' },
        },
      ],
    }
    const notes = attachmentFileNotes([element], [], FILE)
    const adapter = {
      space: 'app-viewport' as const,
      targetOf: () => element.targets[0]!,
      boxOf: (target: AppNote['targets'][number]) =>
        target.kind === 'element' ? target.rect : undefined,
    }
    expect(attachmentMarksOf(notes, adapter, {}, SHOWN)).toEqual([
      {
        id: 'e',
        badge: '1',
        agent: false,
        kind: 'element',
        box: { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' },
      },
    ])
  })

  it('draws nothing without an adapter or a size', () => {
    const notes = attachmentFileNotes([note('a', 1)], [], FILE)
    expect(attachmentMarksOf(notes, undefined, { page: 1 }, SHOWN)).toEqual([])
    expect(
      attachmentMarksOf(
        notes,
        attachmentPointingAdapter('pages'),
        { page: 1 },
        {
          ...SHOWN,
          drawnWidth: 0,
        },
      ),
    ).toEqual([])
  })
})

describe('attachmentActivityTarget', () => {
  it('reads the agent’s box on a page, a frame and an image in their spaces', () => {
    const box = { x: 1, y: 2, width: 3, height: 4 }
    expect(attachmentActivityTarget({ rect: { ...box, page: 3 } }, 'pages')).toEqual({
      kind: 'area',
      page: 3,
      rect: { ...box, space: 'page-pt' },
    })
    expect(attachmentActivityTarget({ rect: { ...box, timeSec: 13 } }, 'video')).toEqual({
      kind: 'moment',
      timeSec: 13,
      rect: { ...box, space: 'media-px' },
    })
    expect(attachmentActivityTarget({ rect: box }, 'image')).toEqual({
      kind: 'area',
      rect: { ...box, space: 'media-px' },
    })
  })

  it('reads nothing without a box with room, or on lines and pages of HTML', () => {
    expect(attachmentActivityTarget({}, 'image')).toBeUndefined()
    expect(
      attachmentActivityTarget({ rect: { x: 0, y: 0, width: 0, height: 4 } }, 'image'),
    ).toBeUndefined()
    expect(
      attachmentActivityTarget({ rect: { x: 0, y: 0, width: 4, height: 4 } }, 'lines'),
    ).toBeUndefined()
    expect(
      attachmentActivityTarget({ rect: { x: 0, y: 0, width: 4, height: 4 } }, 'video'),
    ).toBeUndefined()
  })
})
