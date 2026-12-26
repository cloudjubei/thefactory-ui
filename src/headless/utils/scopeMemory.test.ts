import { describe, expect, it } from 'vitest'
import type { ScopeMemory, ScopeMemoryEntry, WorkQueueScope } from 'thefactory-tools/types'

import {
  scopeMemoryArrived,
  scopeMemoryChanged,
  scopeMemoryEditOf,
  scopeMemoryStopOf,
  scopeMemoryView,
  scopeMemoryWhen,
} from './scopeMemory'
import { SCOPE_MEMORY_TIME } from './scopeMemoryConstants'
import type { ScopeMemoryViewInput } from './scopeMemoryTypes'

const { minute: MIN, hour: HR, day: DAY } = SCOPE_MEMORY_TIME
const NOW = 1_800_000_000_000
const PROJECT: WorkQueueScope = { kind: 'project', projectId: 'tools' }

const entry = (
  over: Partial<ScopeMemoryEntry> & Pick<ScopeMemoryEntry, 'key'>,
): ScopeMemoryEntry => ({
  kind: 'fault',
  text: `Entry ${over.key}`,
  by: 'manager',
  at: NOW - DAY,
  ...over,
})

const memory = (entries: ScopeMemoryEntry[], version = 3): ScopeMemory => ({ version, entries })

const input = (over: Partial<ScopeMemoryViewInput> = {}): ScopeMemoryViewInput => ({
  now: NOW,
  scope: PROJECT,
  folded: new Set(),
  fresh: new Set(),
  removed: false,
  ...over,
})

const many = (n: number, by: ScopeMemoryEntry['by'] = 'manager') =>
  Array.from({ length: n }, (_, i) => entry({ key: `k${i}`, by }))

describe('scopeMemoryWhen', () => {
  it('reads minutes, hours, yesterday and days', () => {
    expect(scopeMemoryWhen(NOW, NOW - 20_000)).toBe('just now')
    expect(scopeMemoryWhen(NOW, NOW + 5_000)).toBe('just now')
    expect(scopeMemoryWhen(NOW, NOW - 20 * MIN)).toBe('20 min ago')
    expect(scopeMemoryWhen(NOW, NOW - HR)).toBe('1 hour ago')
    expect(scopeMemoryWhen(NOW, NOW - 9 * HR)).toBe('9 hours ago')
    expect(scopeMemoryWhen(NOW, NOW - DAY - HR)).toBe('yesterday')
    expect(scopeMemoryWhen(NOW, NOW - 6 * DAY)).toBe('6 days ago')
  })
})

describe('scopeMemoryStopOf', () => {
  it('opens the run of the newest stop ref, in the project or group the memory is kept for', () => {
    expect(
      scopeMemoryStopOf(PROJECT, ['run/r1/stop/100', 'https://example.test', 'run/r2/stop/200']),
    ).toEqual({ runId: 'r2', scope: { kind: 'project', projectId: 'tools' } })
    expect(scopeMemoryStopOf({ kind: 'group', groupId: 'g' }, ['run/r9/stop/1'])).toEqual({
      runId: 'r9',
      scope: { kind: 'group', groupId: 'g' },
    })
  })

  it('has none without a stop ref, and none in the Overseer, whose runs live elsewhere', () => {
    expect(scopeMemoryStopOf(PROJECT, undefined)).toBeUndefined()
    expect(scopeMemoryStopOf(PROJECT, ['https://example.test', 'run/r1'])).toBeUndefined()
    expect(scopeMemoryStopOf({ kind: 'overseer' }, ['run/r1/stop/1'])).toBeUndefined()
  })
})

describe('scopeMemoryChanged', () => {
  const base = memory([
    entry({ key: 'a', kind: 'decision', by: 'manager', seen: 3, refs: ['run/r/stop/1'] }),
    entry({ key: 'b' }),
  ])

  it('adds the person’s new entry at the end, under its key', () => {
    const next = scopeMemoryChanged(
      base,
      [{ kind: 'add', key: 'watch:dark', entry: { kind: 'watch', text: 'Watch the dark theme.' } }],
      NOW,
    )
    expect(next.entries.slice(0, 2)).toEqual(base.entries)
    expect(next.entries.slice(2)).toEqual([
      { key: 'watch:dark', kind: 'watch', text: 'Watch the dark theme.', by: 'person', at: NOW },
    ])
  })

  it('counts an added entry on the one that holds its key, keeping that one’s words and author', () => {
    const next = scopeMemoryChanged(
      base,
      [{ kind: 'add', key: 'a', entry: { kind: 'decision', text: 'entry A' } }],
      NOW,
    )
    expect(next.entries).toEqual([{ ...base.entries[0], seen: 4 }, base.entries[1]])
  })

  it('makes an edited entry the person’s in its place, keeping its history and refs, and counts its change as just reported', () => {
    const next = scopeMemoryChanged(
      base,
      [{ kind: 'edit', key: 'a', entry: { kind: 'fault', text: 'New words' } }],
      NOW,
    )
    expect(next.entries[0]).toEqual({
      ...base.entries[0],
      kind: 'fault',
      text: 'New words',
      by: 'person',
      lastAt: NOW,
    })
  })

  it('counts a new kind alone as a change', () => {
    const reported = entry({ key: 'w', kind: 'watch', text: 'Same words', lastAt: NOW - 1000 })
    const next = scopeMemoryChanged(
      memory([reported]),
      [{ kind: 'edit', key: 'w', entry: { kind: 'fault', text: 'Same words' } }],
      NOW,
    )
    expect(next.entries).toEqual([{ ...reported, kind: 'fault', by: 'person', lastAt: NOW }])
  })

  it('keeps the author and recency of an entry its edits leave as it was stored', () => {
    const reported = entry({ key: 'a', kind: 'decision', text: 'Same words', lastAt: NOW - 1000 })
    const held = memory([reported])
    const edit = (text: string) =>
      ({ kind: 'edit', key: 'a', entry: { kind: 'decision', text } }) as const
    expect(scopeMemoryChanged(held, [edit('Same words')], NOW)).toEqual(held)
    expect(scopeMemoryChanged(held, [edit('Other'), edit('Same words')], NOW)).toEqual(held)
    const beside = scopeMemoryChanged(
      memory([reported, entry({ key: 'b' })]),
      [edit('Other'), { kind: 'remove', key: 'b' }, edit('Same words')],
      NOW,
    )
    expect(beside.entries).toEqual([reported])
  })

  it('keeps an edit whose entry went meanwhile, as a new entry of the person’s', () => {
    const next = scopeMemoryChanged(
      memory([entry({ key: 'b' })]),
      [{ kind: 'edit', key: 'a', entry: { kind: 'decision', text: 'Kept' } }],
      NOW,
    )
    expect(next.entries.map((e) => [e.key, e.text, e.by])).toEqual([
      ['b', 'Entry b', 'manager'],
      ['a', 'Kept', 'person'],
    ])
  })

  it('removes an entry, and a removal of one already gone changes nothing', () => {
    expect(scopeMemoryChanged(base, [{ kind: 'remove', key: 'a' }], NOW).entries).toEqual([
      base.entries[1],
    ])
    expect(scopeMemoryChanged(base, [{ kind: 'remove', key: 'zz' }], NOW)).toBe(base)
  })

  it('puts a removed entry back where it was: as it was while the removal is not saved, the person’s once it is', () => {
    const gone = base.entries[0]!
    const restore = { kind: 'restore', entry: gone, index: 0 } as const
    expect(scopeMemoryChanged(base, [{ kind: 'remove', key: 'a' }, restore], NOW)).toBe(base)
    expect(scopeMemoryChanged(base, [restore], NOW)).toBe(base)
    const without = scopeMemoryChanged(base, [{ kind: 'remove', key: 'a' }], NOW)
    expect(scopeMemoryChanged(without, [restore], NOW).entries).toEqual([
      {
        key: 'a',
        kind: 'decision',
        text: 'Entry a',
        by: 'person',
        at: NOW,
        refs: ['run/r/stop/1'],
      },
      base.entries[1],
    ])
    expect(
      scopeMemoryChanged(memory([]), [{ ...restore, index: 5 }], NOW).entries.map((e) => e.key),
    ).toEqual(['a'])
  })
})

describe('scopeMemoryEditOf', () => {
  it('sends every entry in order with its key and refs, the changes made on them', () => {
    const held = memory([
      entry({ key: 'a', kind: 'decision', text: 'One', refs: ['run/r/stop/1'] }),
      entry({ key: 'b' }),
    ])
    expect(
      scopeMemoryEditOf(held, [
        { kind: 'add', key: 'watch:two', entry: { kind: 'watch', text: 'Two' } },
        { kind: 'remove', key: 'b' },
      ]),
    ).toEqual({
      version: 3,
      entries: [
        { kind: 'decision', text: 'One', key: 'a', refs: ['run/r/stop/1'] },
        { kind: 'watch', text: 'Two', key: 'watch:two' },
      ],
    })
  })

  it('sends nothing for changes that come to nothing', () => {
    expect(
      scopeMemoryEditOf(memory([entry({ key: 'a' })]), [
        { kind: 'add', key: 'watch:two', entry: { kind: 'watch', text: 'Two' } },
        { kind: 'remove', key: 'watch:two' },
      ]),
    ).toBeUndefined()
  })
})

describe('scopeMemoryArrived', () => {
  it('names the entries added meanwhile and who added the newest', () => {
    const before = memory([entry({ key: 'a' })])
    const after = memory([
      entry({ key: 'a' }),
      entry({ key: 'b', by: 'supervisor', at: NOW - HR }),
      entry({ key: 'c', by: 'manager', at: NOW - MIN }),
    ])
    expect(scopeMemoryArrived(before, after)).toEqual({ keys: ['b', 'c'], by: 'manager' })
  })

  it('names no one when nothing was added, only changed', () => {
    const before = memory([entry({ key: 'a' })])
    expect(scopeMemoryArrived(before, memory([entry({ key: 'a', seen: 2 })]))).toEqual({
      keys: [],
    })
  })
})

describe('scopeMemoryView', () => {
  it('groups decisions, known faults and things to watch, the person’s first then the most recently reported', () => {
    const view = scopeMemoryView(
      memory([
        entry({ key: 'f-old', kind: 'fault', at: NOW - 5 * DAY }),
        entry({ key: 'w', kind: 'watch', by: 'person' }),
        entry({ key: 'f-recent', kind: 'fault', at: NOW - 5 * DAY, lastAt: NOW - MIN }),
        entry({ key: 'd-manager', kind: 'decision', at: NOW - MIN }),
        entry({ key: 'd-mine', kind: 'decision', by: 'person', at: NOW - 6 * DAY }),
      ]),
      input(),
    )
    expect(view.count).toBe(5)
    expect(view.sections.map((s) => [s.kind, s.title, s.count, s.open])).toEqual([
      ['decision', 'Decisions', 2, true],
      ['fault', 'Known faults', 2, true],
      ['watch', 'To watch', 1, true],
    ])
    expect(view.sections.map((s) => s.rows.map((r) => r.key))).toEqual([
      ['d-mine', 'd-manager'],
      ['f-recent', 'f-old'],
      ['w'],
    ])
    expect(view.empty).toBe(false)
    expect(view.cap).toBe('room')
    expect(view.capLine).toBeUndefined()
  })

  it('reads who wrote a row, how often it was seen past once, when it was last reported, and its stop', () => {
    const view = scopeMemoryView(
      memory([
        entry({
          key: 'a',
          by: 'supervisor',
          seen: 7,
          lastAt: NOW - 20 * MIN,
          refs: ['run/r4/stop/9'],
        }),
        entry({ key: 'b', kind: 'decision', by: 'person', seen: 1, at: NOW - 3 * DAY }),
      ]),
      input(),
    )
    const fault = view.sections[1]!.rows[0]!
    expect(fault.meta).toBe('Supervisor · Seen 7× · 20 min ago')
    expect(fault.stop).toEqual({ runId: 'r4', scope: PROJECT })
    const decision = view.sections[0]!.rows[0]!
    expect(decision.meta).toBe('You · 3 days ago')
    expect(decision.stop).toBeUndefined()
  })

  it('folds a section to its count, and keeps it open while the person writes in it', () => {
    const entries = [entry({ key: 'a', kind: 'decision' }), entry({ key: 'b', kind: 'fault' })]
    const folded = new Set(['decision', 'fault'] as const)
    const view = scopeMemoryView(memory(entries), input({ folded }))
    expect(view.sections.map((s) => [s.open, s.count])).toEqual([
      [false, 1],
      [false, 1],
      [true, 0],
    ])
    const editing = scopeMemoryView(
      memory(entries),
      input({ folded, draft: { key: 'a', kind: 'decision', text: 'x' } }),
    )
    expect(editing.sections[0]!.open).toBe(true)
    expect(editing.sections[0]!.rows[0]!.editing).toBe(true)
    const adding = scopeMemoryView(
      memory(entries),
      input({ folded, draft: { kind: 'fault', text: '' } }),
    )
    expect(adding.sections[1]!).toMatchObject({ open: true, adding: true })
    expect(adding.sections[0]!).toMatchObject({ open: false, adding: false })
  })

  it('opens the editor with its kind, words, counter and Add or Save', () => {
    const adding = scopeMemoryView(memory([]), input({ draft: { kind: 'watch', text: 'abc' } }))
    expect(adding.draft).toEqual({
      kind: 'watch',
      text: 'abc',
      counter: '3 / 240',
      saveLabel: 'Add',
    })
    expect(adding.empty).toBe(false)
    const editing = scopeMemoryView(
      memory([entry({ key: 'a' })]),
      input({ draft: { key: 'a', kind: 'fault', text: '' } }),
    )
    expect(editing.draft?.saveLabel).toBe('Save')
  })

  it('is empty with nothing kept and nothing being added', () => {
    const view = scopeMemoryView(memory([]), input())
    expect(view.empty).toBe(true)
    expect(view.count).toBe(0)
    expect(view.sections.every((s) => s.rows.length === 0)).toBe(true)
  })

  it('says it is nearly full from 36 entries, and full at 40', () => {
    expect(scopeMemoryView(memory(many(35)), input()).cap).toBe('room')
    const near = scopeMemoryView(memory(many(38)), input())
    expect(near.cap).toBe('near')
    expect(near.capLine).toBe(
      'Nearly full: 38 of 40. When full, the least recent entries not yours make room.',
    )
    const full = scopeMemoryView(memory(many(40)), input())
    expect(full.cap).toBe('full')
    expect(full.capLine).toBe('Full: 40 of 40. Remove one to add.')
  })

  it('marks what arrived meanwhile, carries the note, and says when an entry can be put back', () => {
    const view = scopeMemoryView(
      memory([entry({ key: 'a' }), entry({ key: 'b' })]),
      input({ fresh: new Set(['b']), removed: true, note: 'Changed.' }),
    )
    expect(view.sections[1]!.rows.map((r) => [r.key, r.fresh])).toEqual([
      ['a', false],
      ['b', true],
    ])
    expect(view.removed).toBe(true)
    expect(view.note).toBe('Changed.')
  })
})
