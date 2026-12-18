import { describe, expect, it } from 'vitest'
import type { AppNote } from './appNotesTypes'
import { attachmentEarlierNotes } from './attachmentEarlierNotes'
import type { ChatMessageLike } from './chatTypes'

const FILE = '.factory/attachments/chat/0a1b30-welcome-v2.html'
const OTHER = '.factory/attachments/chat/0a1b31-other.png'
const BOX = { x: 1, y: 2, width: 3, height: 4, space: 'app-viewport' as const }

const note = (id: string, file: string, patch: Partial<AppNote> = {}): AppNote => ({
  id,
  projectId: '',
  comment: `note ${id}`,
  targets: [{ kind: 'area', rect: BOX }],
  source: { kind: 'attachment', file, media: 'html' },
  kind: 'mark',
  ...patch,
})

const message = (
  role: 'user' | 'assistant',
  completedAt: string,
  appNotes: AppNote[],
): ChatMessageLike & { appNotes: AppNote[] } => ({
  role,
  content: '',
  startedAt: completedAt,
  completedAt,
  appNotes,
})

const MESSAGES = [
  message('user', '2026-12-12T14:02:00', [
    note('n1', FILE, {
      kind: 'pick',
      targets: [{ kind: 'element', selector: '#trial', outerHtml: '<a>Start free trial</a>' }],
    }),
    note('n2', OTHER),
    note('n3', FILE),
  ]),
  message('assistant', '2026-12-12T14:03:00', [note('n1', FILE, { author: 'agent' })]),
]

describe('attachmentEarlierNotes', () => {
  it('lists every note sent on the file, numbered as its message numbers it, saying which message', () => {
    const earlier = attachmentEarlierNotes(MESSAGES, FILE)
    expect(earlier.rows.map((row) => [row.number, row.where, row.agent])).toEqual([
      [1, 'Pick · your message 14:02', false],
      [3, 'Mark · your message 14:02', false],
      [1, 'Mark · agent’s message 14:03', true],
    ])
    expect(earlier.rows.map((row) => row.comment)).toEqual(['note n1', 'note n3', 'note n1'])
  })

  it('keeps the rows and the marks drawn apart from the composer’s ids, one id each', () => {
    const earlier = attachmentEarlierNotes(MESSAGES, FILE)
    const ids = earlier.rows.map((row) => row.id)
    expect(new Set(ids).size).toBe(3)
    expect(ids).not.toContain('n1')
    expect(earlier.drawn.map((one) => one.id)).toEqual(ids)
    expect(earlier.drawn[0]?.targets).toEqual(MESSAGES[0]!.appNotes[0]!.targets)
  })

  it('is empty for a file no message has notes on', () => {
    expect(attachmentEarlierNotes(MESSAGES, '.factory/attachments/chat/none.pdf')).toEqual({
      rows: [],
      drawn: [],
    })
  })
})
