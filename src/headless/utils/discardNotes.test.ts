import { describe, expect, it } from 'vitest'

import type { ChatDiscardNote } from '../api/generated'
import {
  diffNotesUnder,
  discardNotesLabel,
  isNotedDiffLine,
  withDiscardNoteChosen,
  withDiscardNotes,
} from './discardNotes'

const left: ChatDiscardNote = {
  id: 'l',
  runId: 'd',
  path: 'src/total.ts',
  kind: 'left',
  at: 3,
  now: ['  rate\n', '  unit\r\n'],
  other: [],
  after: 'b\n',
}
const out: ChatDiscardNote = {
  id: 'o',
  runId: 'd',
  path: 'src/total.ts',
  kind: 'out',
  at: 2,
  now: ['b\n'],
  other: ['b = 2\n'],
}
const patch = ['@@ -1,3 +1,5 @@', ' a', ' b', '+  rate', '+  unit', ' c'].join('\n')
const file = { path: 'src/total.ts', patch }

describe('discardNotesLabel', () => {
  it.each([
    [undefined, undefined],
    [[], undefined],
    [[left], '2 discarded lines still here'],
    [[{ ...left, now: ['x\n'] }], '1 discarded line still here'],
    [[out], '1 edit taken out'],
    [[left, out, { ...out, id: 'p' }], '2 discarded lines still here · 2 edits taken out'],
    [[{ ...left, chosenAt: 1 }], undefined],
  ])('%#', (notes, label) => {
    expect(discardNotesLabel(notes as ChatDiscardNote[] | undefined)).toBe(label)
  })
})

describe('withDiscardNotes', () => {
  it('puts each at its line of the diff', () => {
    const { files, loose } = withDiscardNotes([file, { path: 'other.ts' }], [left, out])
    expect(loose).toEqual([])
    expect(files[1]).toEqual({ path: 'other.ts' })
    expect(files[0]!.discardNotes).toEqual({
      label: '2 discarded lines still here · 1 edit taken out',
      lines: [
        {
          id: 'l',
          from: 3,
          under: 4,
          gone: [],
          text: 'From the discarded change',
          action: 'Remove',
        },
        {
          id: 'o',
          under: 2,
          gone: ['b = 2'],
          text: 'This chat’s edit, taken out',
          action: 'Put back',
        },
      ],
    })
  })

  it('lists one whose line the diff does not show, and one whose file has no change', () => {
    const { files, loose } = withDiscardNotes(
      [file],
      [
        { ...left, at: 90 },
        { ...out, path: 'src/gone.ts' },
      ],
    )
    expect(files[0]!.discardNotes).toEqual({ label: '2 discarded lines still here', lines: [] })
    expect(loose).toEqual([
      {
        id: 'l',
        text: 'From the discarded change, still in total.ts line 90',
        code: 'rate\n  unit',
        action: 'Remove',
      },
      {
        id: 'o',
        text: 'An edit to gone.ts line 2, taken out with the discarded change',
        code: 'b = 2',
        action: 'Put back',
      },
    ])
  })

  it('lists decided ones to undo, and marks nothing of them on the file', () => {
    const chosen = withDiscardNoteChosen([left, out], 'l', 7).map((n) =>
      n.id === 'o' ? { ...n, chosenAt: 8 } : n,
    )
    const { files, loose } = withDiscardNotes([file], chosen)
    expect(files[0]).toBe(file)
    expect(loose).toEqual([
      { id: 'l', text: '2 lines removed from total.ts', action: 'Undo' },
      { id: 'o', text: 'Edit put back in total.ts', action: 'Undo' },
    ])
  })

  it('leaves files as they are without notes', () => {
    expect(withDiscardNotes([file], undefined)).toEqual({ files: [file], loose: [] })
  })
})

describe('lines of a diff', () => {
  const notes = withDiscardNotes([file], [left, out]).files[0]!.discardNotes!.lines
  it('tints the lines still there, not the ones an edit went out of, nor a removed line', () => {
    const tinted = [1, 2, 3, 4, 5].filter((newLine) =>
      isNotedDiffLine({ type: 'ctx', newLine }, notes),
    )
    expect(tinted).toEqual([3, 4])
    expect(isNotedDiffLine({ type: 'del', newLine: 3 }, notes)).toBe(false)
  })

  it('puts a note under its last line only', () => {
    expect(
      [1, 2, 3, 4].map((newLine) => diffNotesUnder({ type: 'add', newLine }, notes).length),
    ).toEqual([0, 1, 0, 1])
    expect(diffNotesUnder({ type: 'del' }, notes)).toEqual([])
  })
})

describe('withDiscardNoteChosen', () => {
  it('swaps the versions, and swapping again gives back what was', () => {
    const once = withDiscardNoteChosen([left, out], 'l', 5)
    expect(once[0]).toMatchObject({ now: [], other: left.now, chosenAt: 5 })
    expect(once[1]).toBe(out)
    expect(withDiscardNoteChosen(once, 'l', 6)).toEqual([left, out])
  })
})
