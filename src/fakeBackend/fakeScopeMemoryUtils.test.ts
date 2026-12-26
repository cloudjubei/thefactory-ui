import { describe, expect, it } from 'vitest'
import type { ScopeMemory, ScopeMemoryEdit } from 'thefactory-tools/types'
import { scopeMemoryReplace } from 'thefactory-tools/utils'

import { fakeScopeMemoryEditOf, fakeScopeMemoryReplaced } from './fakeScopeMemoryUtils'

const NOW = 1_900_000_000_000

describe('fakeScopeMemoryEditOf', () => {
  it('reads the version and every entry, trimmed, with its key and refs', () => {
    expect(
      fakeScopeMemoryEditOf({
        version: 2,
        entries: [
          { kind: 'decision', text: '  One  ', key: 'k', refs: ['run/r/stop/1'] },
          { kind: 'watch', text: 'Two', key: ' ' },
        ],
      }),
    ).toEqual({
      edit: {
        version: 2,
        entries: [
          { kind: 'decision', text: 'One', key: 'k', refs: ['run/r/stop/1'] },
          { kind: 'watch', text: 'Two' },
        ],
      },
    })
  })

  it('says what is wrong as the backend does', () => {
    const error = (value: unknown) => (fakeScopeMemoryEditOf(value) as { error: string }).error
    expect(error([])).toBe('The edit is { version, entries }.')
    expect(error({ entries: [] })).toBe('`version` is the version the edit was made against.')
    expect(error({ version: 1 })).toBe('`entries` is the list of entries to keep.')
    expect(error({ version: 1, entries: ['x'] })).toBe('entries[0] is not an entry.')
    expect(error({ version: 1, entries: [{ kind: 'note', text: 'x' }] })).toBe(
      'entries[0].kind is one of: decision, fault, watch.',
    )
    expect(error({ version: 1, entries: [{ kind: 'fault', text: ' ' }] })).toBe(
      'entries[0].text is required.',
    )
    expect(error({ version: 1, entries: [{ kind: 'fault', text: 'x'.repeat(241) }] })).toBe(
      'entries[0].text is longer than 240 characters.',
    )
    const many = Array.from({ length: 41 }, (_, i) => ({ kind: 'fault', text: `e${i}` }))
    expect(error({ version: 1, entries: many })).toBe('A scope keeps at most 40 entries.')
  })
})

describe('fakeScopeMemoryReplaced', () => {
  const current = {
    version: 3,
    entries: [
      {
        key: 'a',
        kind: 'fault' as const,
        text: 'A',
        by: 'manager' as const,
        at: 1,
        seen: 4,
        refs: ['run/r/stop/1'],
      },
      { key: 'b', kind: 'watch' as const, text: 'B', by: 'supervisor' as const, at: 2 },
    ],
  }

  it('keeps an unchanged entry’s author and history, makes a changed or new one the person’s, and counts one sent twice, and drops the rest', () => {
    const next = fakeScopeMemoryReplaced(
      current,
      {
        version: 3,
        entries: [
          { kind: 'decision', text: 'New one' },
          { kind: 'fault', text: 'A', key: 'a' },
          { kind: 'fault', text: 'A', key: 'a' },
        ],
      },
      NOW,
    )
    expect(next).toEqual({
      version: 4,
      updatedAt: NOW,
      entries: [
        { key: 'decision:new-one', kind: 'decision', text: 'New one', by: 'person', at: NOW },
        { ...current.entries[0], seen: 5 },
      ],
    })
    const edited = fakeScopeMemoryReplaced(
      current,
      { version: 3, entries: [{ kind: 'fault', text: 'B!', key: 'b' }] },
      NOW,
    )
    expect(edited.entries[0]).toEqual({
      key: 'b',
      kind: 'fault',
      text: 'B!',
      by: 'person',
      at: 2,
      lastAt: NOW,
    })
  })
  it.each<[string, ScopeMemoryEdit['entries']]>([
    ['nothing changed', [{ kind: 'fault', text: 'A', key: 'a', refs: ['run/r/stop/1'] }]],
    ['other words', [{ kind: 'watch', text: 'B, reworded', key: 'b' }]],
    ['another kind', [{ kind: 'decision', text: 'A', key: 'a', refs: ['run/r/stop/1'] }]],
    [
      'an add under a held key',
      [
        { kind: 'fault', text: 'A', key: 'a', refs: ['run/r/stop/1'] },
        { kind: 'fault', text: 'a.', key: 'a', refs: ['run/r/stop/2'] },
        { kind: 'watch', text: 'B', key: 'b' },
        { kind: 'watch', text: 'b', key: 'b' },
      ],
    ],
    ['an entry put back', [{ kind: 'watch', text: 'Gone', key: 'gone', refs: ['run/r/stop/9'] }]],
  ])('saves as the backend does: %s', (_name, entries) => {
    const held: ScopeMemory = current
    const real = scopeMemoryReplace(held, { version: 3, entries }, NOW, 'person')
    expect(real).toEqual({
      kind: 'saved',
      memory: fakeScopeMemoryReplaced(held, { version: 3, entries }, NOW),
    })
  })
})
