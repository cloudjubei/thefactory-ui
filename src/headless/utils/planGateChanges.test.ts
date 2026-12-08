import { describe, expect, it } from 'vitest'

import {
  planGateChangedRows,
  planGateChangesNothing,
  planGateClamp,
  planGateFeatureViews,
  planGateFieldView,
  planGateOneLine,
  planGateSameWords,
  planGateTextNote,
} from './planGateChanges'
import type { PlanGateFeatureView } from './planGateChangesTypes'

describe('planGateSameWords', () => {
  it('treats bullets, numbering, emphasis and spacing as formatting', () => {
    expect(planGateSameWords('Each tier. Nothing else.', '- Each tier.\n- Nothing else.')).toBe(
      true,
    )
    expect(planGateSameWords('1. Read it\n2. Run it', '* Read it\n*   **Run** it')).toBe(true)
  })

  it('tells a changed word apart', () => {
    expect(planGateSameWords('Read it', 'Read them')).toBe(false)
  })
})

describe('planGateTextNote', () => {
  it('says Formatting only when only the formatting moved', () => {
    expect(planGateTextNote('a b c', '- a\n- b\n- c')).toBe('Formatting only')
  })

  it('counts words added and removed', () => {
    expect(planGateTextNote('a b', 'a b c d')).toBe('+2 words')
    expect(planGateTextNote('a b c d', 'a')).toBe('−3 words')
  })

  it('says Reworded when as many words differ', () => {
    expect(planGateTextNote('a b', 'a c')).toBe('Reworded')
  })
})

describe('planGateClamp', () => {
  it('keeps a short text whole', () => {
    expect(planGateClamp('one\ntwo\n')).toEqual({ text: 'one\ntwo', clamped: false })
  })

  it('cuts to the first three lines', () => {
    expect(planGateClamp('1\n2\n3\n4')).toEqual({ text: '1\n2\n3…', clamped: true })
  })

  it('cuts a long single line by its length', () => {
    const cut = planGateClamp('word '.repeat(80))
    expect(cut.clamped).toBe(true)
    expect(cut.text.endsWith('…')).toBe(true)
    expect(cut.text.length).toBeLessThanOrEqual(271)
  })

  it('takes another line count', () => {
    expect(planGateClamp('1\n2', 1)).toEqual({ text: '1…', clamped: true })
  })
})

describe('planGateOneLine', () => {
  it('drops bullets and joins lines, keeping numbering', () => {
    expect(planGateOneLine('- a\n- b\n\n1. c')).toBe('a b 1. c')
  })
})

describe('planGateFieldView', () => {
  it('reads a changed text with what it was, its note and preview', () => {
    expect(planGateFieldView({ field: 'acceptance', before: 'A b.', after: '- A b.' })).toEqual({
      kind: 'text',
      field: 'acceptance',
      label: 'Acceptance',
      before: 'A b.',
      after: '- A b.',
      long: false,
      note: 'Formatting only',
      preview: 'A b.',
    })
  })

  it('marks a text long when either side is clamped', () => {
    const long = '1\n2\n3\n4'
    expect(planGateFieldView({ field: 'plan', before: long, after: 'x' })).toMatchObject({
      long: true,
    })
    expect(planGateFieldView({ field: 'plan', before: 'x', after: long })).toMatchObject({
      long: true,
    })
  })

  it('reads a text with nothing before as having no note', () => {
    expect(planGateFieldView({ field: 'description', after: 'New' })).toMatchObject({
      kind: 'text',
      label: 'Description',
      note: '',
    })
    expect(planGateFieldView({ field: 'description', after: 'New' })).not.toHaveProperty('before')
  })

  it('reads a non-text value without JSON', () => {
    expect(planGateFieldView({ field: 'title', before: { a: 1 }, after: 3 })).toMatchObject({
      after: '3',
      preview: '3',
    })
  })

  it('reads context as items added, removed and kept, with counts', () => {
    const view = planGateFieldView({
      field: 'context',
      before: ['a.ts', 'b.ts', 'c.md'],
      after: ['a.ts', 'b.ts', 'd.ts', 'e.ts'],
    })
    expect(view).toEqual({
      kind: 'list',
      field: 'context',
      label: 'Context files',
      items: [
        { text: 'd.ts', sign: 'added' },
        { text: 'e.ts', sign: 'added' },
        { text: 'c.md', sign: 'removed' },
        { text: 'a.ts', sign: 'kept' },
        { text: 'b.ts', sign: 'kept' },
      ],
      note: '+2 −1',
      preview: '+ d.ts  + e.ts  − c.md',
    })
  })

  it('reads a list with only removals and one with nothing before', () => {
    expect(planGateFieldView({ field: 'blockers', before: ['x'], after: [] })).toMatchObject({
      note: '−1',
      preview: '− x',
    })
    expect(planGateFieldView({ field: 'context', after: ['a', 'b'] })).toMatchObject({
      note: '+2',
    })
  })

  it('reads a proof plan as kinds and notes, never JSON', () => {
    expect(
      planGateFieldView({
        field: 'proofPlan',
        before: { kinds: ['unit-tests', 'checks'], notes: 'Old.' },
        after: { kinds: ['unit-tests', 'checks', 'code-review'], notes: 'New.' },
      }),
    ).toEqual({
      kind: 'proof',
      field: 'proofPlan',
      label: 'Proof plan',
      kinds: [
        { text: 'Code review', sign: 'added' },
        { text: 'Unit tests', sign: 'kept' },
        { text: 'Checks', sign: 'kept' },
      ],
      notesBefore: 'Old.',
      notesAfter: 'New.',
      note: '+1 · Notes',
      preview: '+ Code review',
    })
  })

  it('previews a proof plan whose notes alone changed by its notes', () => {
    const view = planGateFieldView({
      field: 'proofPlan',
      before: { kinds: ['checks'] },
      after: { kinds: ['checks'], notes: 'Show the\n- tiers' },
    })
    expect(view).toMatchObject({ note: 'Notes', preview: 'Show the tiers' })
    expect(view).not.toHaveProperty('notesBefore')
  })

  it('keeps an unknown proof kind by its id and drops blank notes', () => {
    expect(
      planGateFieldView({ field: 'proofPlan', after: { kinds: ['odd-kind'], notes: '  ' } }),
    ).toMatchObject({ kinds: [{ text: 'odd-kind', sign: 'added' }] })
    expect(planGateFieldView({ field: 'proofPlan', after: 'nonsense' })).toMatchObject({
      kinds: [],
      preview: '',
    })
  })

  it('marks nothing added on a new feature', () => {
    expect(planGateFieldView({ field: 'context', after: ['a', 'b'] }, true)).toMatchObject({
      items: [
        { text: 'a', sign: 'kept' },
        { text: 'b', sign: 'kept' },
      ],
      note: '',
      preview: 'a, b',
    })
    expect(
      planGateFieldView({ field: 'proofPlan', after: { kinds: ['checks'], notes: 'N' } }, true),
    ).toMatchObject({ kinds: [{ text: 'Checks', sign: 'kept' }], note: '', preview: 'Checks' })
    expect(planGateFieldView({ field: 'plan', before: 'x', after: 'y' }, true)).not.toHaveProperty(
      'before',
    )
  })
})

describe('planGateFeatureViews', () => {
  it('reads each feature with its fields, a new one marking nothing added', () => {
    const views = planGateFeatureViews([
      {
        featureId: 'f1',
        title: 'Tiers',
        mark: 'changed',
        fields: [{ field: 'context', before: ['a'], after: ['a', 'b'] }],
      },
      { featureId: 'f2', title: 'Pref', mark: 'new', fields: [{ field: 'context', after: ['c'] }] },
    ])
    expect(views.map((v) => [v.featureId, v.mark, v.fields[0]!.note])).toEqual([
      ['f1', 'changed', '+1'],
      ['f2', 'new', ''],
    ])
  })
})

describe('planGateChangesNothing', () => {
  const unchanged = { spec: [], features: [{ mark: 'unchanged' as const }] }
  const none: PlanGateFeatureView[] = []

  it('is true when nothing is added, changed, dropped or respecced', () => {
    expect(planGateChangesNothing(unchanged as never, none)).toBe(true)
  })

  it('is false when the changes were not read', () => {
    expect(planGateChangesNothing(unchanged as never, undefined)).toBe(false)
  })

  it('is false on a dropped feature, a spec change or any feature change', () => {
    expect(
      planGateChangesNothing({ spec: [], features: [{ mark: 'dropped' }] } as never, none),
    ).toBe(false)
    expect(planGateChangesNothing({ ...unchanged, spec: [{}] } as never, none)).toBe(false)
    expect(
      planGateChangesNothing(unchanged as never, [
        { featureId: 'f', title: 'F', mark: 'new', fields: [] },
      ]),
    ).toBe(false)
  })
})

describe('planGateChangedRows', () => {
  const rows = [
    { id: 'f1', title: 'A', mark: 'new' as const, markLabel: 'New', changed: '' },
    { id: 'f2', title: 'B', mark: 'unchanged' as const, markLabel: 'Unchanged', changed: '' },
    { id: 'f3', title: 'C', mark: 'dropped' as const, markLabel: 'Dropped', changed: '' },
    { id: 'f4', title: 'D', mark: 'unchanged' as const, markLabel: 'Unchanged', changed: '' },
  ]

  it('keeps what the plan adds, changes or drops, in order, and leaves out what it keeps as it is', () => {
    expect(planGateChangedRows(rows, undefined).map((r) => r.id)).toEqual(['f1', 'f3'])
  })

  it('keeps an unchanged row whose fields the plan drafted', () => {
    expect(planGateChangedRows(rows, [{ featureId: 'f4' }]).map((r) => r.id)).toEqual([
      'f1',
      'f3',
      'f4',
    ])
  })
})
