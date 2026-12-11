import { describe, expect, it } from 'vitest'
import {
  appNoteChangeFor,
  liveAgentAppNoteReplies,
  liveAgentAppNotes,
  withAppNoteChange,
} from './appNoteChanges'
import { APP_NOTE_NO_LIVE_CHANGES } from './appNotesConstants'
import type { AppNote, LiveAgentAppNotes } from './appNotesTypes'

const TARGET = { kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' } as const

const agent = (id: string, comment = ''): AppNote => ({
  id,
  projectId: 'p',
  comment,
  author: 'agent',
  targets: [TARGET],
})

const CONTEXT = { type: 'GROUP', groupId: 'g1' } as const

describe('appNoteChangeFor', () => {
  const event = (patch: Record<string, unknown> = {}) => ({
    context: CONTEXT,
    chatKey: '/groups/g1',
    projectId: 'p2',
    action: 'added',
    note: agent('a1'),
    ...patch,
  })

  it('reads a change for this chat, with the page that still shows the note', () => {
    expect(appNoteChangeFor(event({ sessionId: 's1' }), '/groups/g1')).toEqual({
      action: 'added',
      note: agent('a1'),
      page: { projectId: 'p2', sessionId: 's1' },
    })
  })

  it('reads a change with no page when none shows the note or the event names no project', () => {
    expect(appNoteChangeFor(event(), '/groups/g1')).toEqual({ action: 'added', note: agent('a1') })
    expect(
      appNoteChangeFor(event({ sessionId: 's1', projectId: undefined }), '/groups/g1'),
    ).toEqual({ action: 'added', note: agent('a1') })
    expect(appNoteChangeFor(event({ sessionId: 7 }), '/groups/g1')).toEqual({
      action: 'added',
      note: agent('a1'),
    })
  })

  it('ignores another chat and anything that is not a change', () => {
    expect(appNoteChangeFor(event(), '/groups/g2')).toBeNull()
    expect(appNoteChangeFor(event({ action: 'moved' }), '/groups/g1')).toBeNull()
    expect(appNoteChangeFor(event({ note: { id: 3 } }), '/groups/g1')).toBeNull()
    expect(appNoteChangeFor(event({ note: null }), '/groups/g1')).toBeNull()
    expect(appNoteChangeFor(null, '/groups/g1')).toBeNull()
    expect(appNoteChangeFor('x', '/groups/g1')).toBeNull()
  })
})

describe('withAppNoteChange', () => {
  it('keeps an added or changed agent note by id, and forgets it was removed', () => {
    const removed = withAppNoteChange(APP_NOTE_NO_LIVE_CHANGES, {
      action: 'removed',
      note: agent('a1'),
    })
    const added = withAppNoteChange(removed, { action: 'added', note: agent('a1', 'Here') })
    expect([...added.changed.values()]).toEqual([agent('a1', 'Here')])
    expect(added.removed.size).toBe(0)
    const updated = withAppNoteChange(added, { action: 'updated', note: agent('a1', 'There') })
    expect([...updated.changed.values()]).toEqual([agent('a1', 'There')])
  })

  it('drops a removed note and remembers its id', () => {
    const added = withAppNoteChange(APP_NOTE_NO_LIVE_CHANGES, {
      action: 'added',
      note: agent('a1'),
    })
    const removed = withAppNoteChange(added, { action: 'removed', note: agent('a1') })
    expect(removed.changed.size).toBe(0)
    expect([...removed.removed]).toEqual(['a1'])
  })

  it('leaves the notes as they are for a shown note and for a person’s note', () => {
    expect(
      withAppNoteChange(APP_NOTE_NO_LIVE_CHANGES, { action: 'shown', note: agent('a1') }),
    ).toBe(APP_NOTE_NO_LIVE_CHANGES)
    const mine = { ...agent('m1'), author: 'person' as const }
    expect(withAppNoteChange(APP_NOTE_NO_LIVE_CHANGES, { action: 'added', note: mine })).toBe(
      APP_NOTE_NO_LIVE_CHANGES,
    )
    const { author: _author, ...unsigned } = agent('m2')
    expect(withAppNoteChange(APP_NOTE_NO_LIVE_CHANGES, { action: 'updated', note: unsigned })).toBe(
      APP_NOTE_NO_LIVE_CHANGES,
    )
  })
})

describe('liveAgentAppNotes', () => {
  it('is the stored notes while nothing changed', () => {
    const stored = [agent('a1')]
    expect(liveAgentAppNotes(stored, APP_NOTE_NO_LIVE_CHANGES)).toBe(stored)
  })

  it('changes stored notes in place, leaves out removed ones and adds new ones after', () => {
    const live: LiveAgentAppNotes = {
      changed: new Map([
        ['a2', agent('a2', 'Changed')],
        ['a4', agent('a4', 'New')],
      ]),
      removed: new Set(['a1']),
    }
    expect(liveAgentAppNotes([agent('a1'), agent('a2'), agent('a3')], live)).toEqual([
      agent('a2', 'Changed'),
      agent('a3'),
      agent('a4', 'New'),
    ])
  })
})

describe('liveAgentAppNoteReplies', () => {
  it('is the stored replies while nothing changed', () => {
    const stored = [[agent('a1')], [agent('b1')]]
    expect(liveAgentAppNoteReplies(stored, APP_NOTE_NO_LIVE_CHANGES)).toBe(stored)
  })

  it('changes notes in their reply, leaves out removed ones and adds new ones as the reply being written', () => {
    const live: LiveAgentAppNotes = {
      changed: new Map([
        ['b1', agent('b1', 'Changed')],
        ['c1', agent('c1', 'New')],
      ]),
      removed: new Set(['a1']),
    }
    expect(liveAgentAppNoteReplies([[agent('a1')], [agent('b1'), agent('b2')]], live)).toEqual([
      [agent('b1', 'Changed'), agent('b2')],
      [agent('c1', 'New')],
    ])
  })
})
