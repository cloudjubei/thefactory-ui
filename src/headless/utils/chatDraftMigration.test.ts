import { describe, expect, it } from 'vitest'
import { chatDraftWithMarksAsNotes } from './chatDraftMigration'

const VIDEO = '.factory/attachments/chat/0a1b2c-run.mp4'

describe('chatDraftWithMarksAsNotes', () => {
  it('turns the composer’s and each queued message’s marks into moment notes and drops the field', () => {
    const migrated = chatDraftWithMarksAsNotes({
      savedAt: 1,
      text: 'hi',
      videoMarks: [{ video: VIDEO, timeSec: 13, note: 'Spinner' }],
      appNotes: [
        {
          id: 'mark-1',
          projectId: 'p',
          comment: '',
          targets: [{ kind: 'element', selector: '#a', outerHtml: '<b/>' }],
        },
      ],
      pending: [{ id: 'q1', text: 'later', videoMarks: [{ video: VIDEO, timeSec: 2 }] }],
    }) as Record<string, unknown>
    expect(migrated).not.toHaveProperty('videoMarks')
    const notes = migrated.appNotes as {
      id: string
      comment: string
      targets: unknown[]
      source: unknown
    }[]
    expect(notes).toHaveLength(2)
    expect(notes[1]).toEqual({
      id: 'mark-2',
      projectId: '',
      comment: 'Spinner',
      targets: [{ kind: 'moment', timeSec: 13 }],
      source: { kind: 'attachment', file: VIDEO, media: 'video', title: 'run.mp4' },
      author: 'person',
      kind: 'mark',
    })
    const pending = (migrated.pending as Record<string, unknown>[])[0]!
    expect(pending).not.toHaveProperty('videoMarks')
    expect(pending.appNotes).toEqual([
      expect.objectContaining({
        id: 'mark-1',
        comment: '',
        targets: [{ kind: 'moment', timeSec: 2 }],
      }),
    ])
  })

  it('drops a mark that cannot be a note and leaves a draft without marks as it is', () => {
    const plain = { savedAt: 1, text: 'x' }
    expect(chatDraftWithMarksAsNotes(plain)).toBe(plain)
    const migrated = chatDraftWithMarksAsNotes({
      savedAt: 1,
      videoMarks: [{ video: 'shot.png', timeSec: 1 }, { video: VIDEO, timeSec: -1 }, 'x'],
    }) as Record<string, unknown>
    expect(migrated).toEqual({ savedAt: 1 })
  })

  it('leaves anything that is not a stored draft alone', () => {
    expect(chatDraftWithMarksAsNotes(null)).toBeNull()
    expect(chatDraftWithMarksAsNotes([1])).toEqual([1])
    expect(chatDraftWithMarksAsNotes('x')).toBe('x')
    const odd = { pending: 'x', videoMarks: 'y' }
    expect(chatDraftWithMarksAsNotes(odd)).toEqual({ pending: 'x' })
  })
})
