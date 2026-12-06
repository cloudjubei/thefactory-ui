import type { AcceptanceOutsideLine } from 'thefactory-tools/types'

import {
  ACCEPTANCE_OUTSIDE_BELONGS_TO,
  ACCEPTANCE_OUTSIDE_HINT,
} from './acceptanceOutsideViewConstants'
import type {
  AcceptanceOutsideByCriterion,
  AcceptanceOutsideRow,
} from './acceptanceOutsideViewTypes'
import { wordList } from './costDetails'

/**
 * A feature's acceptance points other projects own (`Feature.acceptanceOutside`)
 * as warning rows, one per point in its order: the point, and which projects it
 * belongs to, each named by its title (`titleOf`), else its id. Pure.
 */
export function acceptanceOutsideRows(
  lines: readonly AcceptanceOutsideLine[] | undefined,
  titleOf: (projectId: string) => string | undefined,
): AcceptanceOutsideRow[] {
  const owners = new Map<string, string[]>()
  for (const { line, owner } of lines ?? []) {
    const text = line.trim()
    if (!text) continue
    const named = owners.get(text) ?? []
    if (!named.includes(owner)) named.push(owner)
    owners.set(text, named)
  }
  return [...owners].map(([line, ids], i) => ({
    key: String(i),
    line,
    owners: ids,
    label: ACCEPTANCE_OUTSIDE_BELONGS_TO(wordList(ids.map((id) => titleOf(id)?.trim() || id))),
    hint: ACCEPTANCE_OUTSIDE_HINT,
  }))
}

function wordsOf(text: string): string {
  return text
    .trim()
    .replace(/[.;:!]+$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}

/**
 * Which of a feature's acceptance criteria another project owns: the warning
 * row each criterion is marked with (matched by its words, however spaced,
 * cased or ended), and the rows no criterion matches, to be shown apart. Pure.
 */
export function acceptanceOutsideByCriterion(
  criteria: readonly string[],
  rows: readonly AcceptanceOutsideRow[],
): AcceptanceOutsideByCriterion {
  const byWords = new Map(rows.map((row) => [wordsOf(row.line), row]))
  const marks = criteria.map((criterion) => byWords.get(wordsOf(criterion)))
  return { marks, rest: rows.filter((row) => !marks.includes(row)) }
}
