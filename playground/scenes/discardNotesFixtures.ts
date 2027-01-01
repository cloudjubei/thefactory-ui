import type { ChatDiscardNote } from '../../src/headless/api/generated'

export const DISCARD_NOTES_NOW = Date.UTC(2026, 11, 31, 9, 0)

export const DISCARD_NOTES_FILES = [
  {
    path: 'src/orders/total.ts',
    status: 'M' as const,
    patch: [
      '@@ -38,4 +38,6 @@',
      ' export function total(order) {',
      '+  const items = order.items.filter(isBillable)',
      '   const sum = items.reduce(add, 0)',
      '+  const rate = rateFor(order.country)',
      '   return round(sum)',
      ' }',
    ].join('\n'),
  },
  {
    path: 'src/orders/list.ts',
    status: 'M' as const,
    patch: [
      '@@ -1,2 +1,3 @@',
      ' export const pageSize = 20',
      "+export const order = 'newest'",
      '',
    ].join('\n'),
  },
]

/** A line of the discarded change a later turn has again, in another place. */
export const LINE_LEFT: ChatDiscardNote = {
  id: 'line',
  runId: 'turn-1',
  path: 'src/orders/total.ts',
  kind: 'left',
  at: 41,
  now: ['  const rate = rateFor(order.country)\n'],
  other: [],
}

/** An edit of a later turn that went out with the discarded change. */
export const EDIT_OUT: ChatDiscardNote = {
  id: 'edit',
  runId: 'turn-1',
  path: 'src/orders/total.ts',
  kind: 'out',
  at: 40,
  now: ['  const sum = items.reduce(add, 0)\n'],
  other: ['  const sum = items.reduce(addWithTax, 0)\n'],
}

/** The line above, taken out by the person. */
export const REMOVED: ChatDiscardNote = {
  ...LINE_LEFT,
  now: [],
  other: LINE_LEFT.now,
  chosenAt: DISCARD_NOTES_NOW,
}
