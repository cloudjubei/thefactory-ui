import { PROOF_KIND_LABELS } from 'thefactory-tools/constants'
import type {
  ProofKind,
  StoryPlanFeatureChange,
  StoryPlanFieldChange,
} from 'thefactory-tools/types'

import {
  PLAN_GATE_CHANGES_COPY,
  PLAN_GATE_CLAMP_LINES,
  PLAN_GATE_CLAMP_LINE_CHARS,
  PLAN_GATE_ITEM_SIGNS,
  PLAN_GATE_WORDS_NOTE,
} from './planGateChangesConstants'
import type {
  PlanGateClamp,
  PlanGateFeatureView,
  PlanGateFieldView,
  PlanGateItem,
} from './planGateChangesTypes'
import { STORY_PLAN_FEATURE_FIELD_LABELS } from './storyPlanGateConstants'
import type { StoryPlanFeatureRow, StoryPlanGateView } from './storyPlanGateTypes'

const LIST_MARKER = /^\s*(?:[-*•+]|\d+[.)])\s+/gm

function fieldLabel(field: string): string {
  const word =
    STORY_PLAN_FEATURE_FIELD_LABELS[field as keyof typeof STORY_PLAN_FEATURE_FIELD_LABELS] ?? field
  return word.charAt(0).toUpperCase() + word.slice(1)
}

function words(text: string): string[] {
  return text
    .replace(LIST_MARKER, ' ')
    .replace(/[*_`#>]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function textOf(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return undefined
}

function stringsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.map(textOf).filter((v): v is string => v !== undefined) : []
}

function proofOf(value: unknown): { kinds: string[]; notes?: string } {
  if (typeof value !== 'object' || value === null) return { kinds: [] }
  const { kinds, notes } = value as { kinds?: unknown; notes?: unknown }
  return {
    kinds: stringsOf(kinds).map((k) => PROOF_KIND_LABELS[k as ProofKind] ?? k),
    ...(typeof notes === 'string' && notes.trim() ? { notes } : {}),
  }
}

function itemsOf(
  before: readonly string[],
  after: readonly string[],
  isNew: boolean,
): PlanGateItem[] {
  if (isNew) return after.map((text) => ({ text, sign: 'kept' }))
  return [
    ...after.filter((x) => !before.includes(x)).map((text) => ({ text, sign: 'added' as const })),
    ...before.filter((x) => !after.includes(x)).map((text) => ({ text, sign: 'removed' as const })),
    ...after.filter((x) => before.includes(x)).map((text) => ({ text, sign: 'kept' as const })),
  ]
}

function countsNote(items: readonly PlanGateItem[]): string {
  const added = items.filter((i) => i.sign === 'added').length
  const removed = items.filter((i) => i.sign === 'removed').length
  return [added ? `+${added}` : '', removed ? `−${removed}` : ''].filter(Boolean).join(' ')
}

function itemsPreview(items: readonly PlanGateItem[]): string {
  const changed = items.filter((i) => i.sign !== 'kept')
  if (changed.length === 0) return items.map((i) => i.text).join(', ')
  return changed.map((i) => `${PLAN_GATE_ITEM_SIGNS[i.sign]} ${i.text}`).join('  ')
}

/** A drafted text on one line: list markers dropped, lines joined. Pure. */
export function planGateOneLine(text: string): string {
  return text
    .replace(/^\s*[-*•+]\s+/gm, '')
    .replace(/\s*\n\s*/g, ' ')
    .trim()
}

/**
 * Whether two drafted texts say the same words, differing only in bullets,
 * numbering, emphasis marks or spacing. Pure.
 */
export function planGateSameWords(before: string, after: string): boolean {
  return words(before).join(' ') === words(after).join(' ')
}

/** What changed in a drafted text, in a few words: Formatting only, +N words, −N words or Reworded. Pure. */
export function planGateTextNote(before: string, after: string): string {
  if (planGateSameWords(before, after)) return PLAN_GATE_CHANGES_COPY.formatting
  const delta = words(after).length - words(before).length
  return delta === 0 ? PLAN_GATE_CHANGES_COPY.reworded : PLAN_GATE_WORDS_NOTE(delta)
}

/** A drafted text cut to its first lines, and whether anything was cut. Pure. */
export function planGateClamp(text: string, lines: number = PLAN_GATE_CLAMP_LINES): PlanGateClamp {
  const max = lines * PLAN_GATE_CLAMP_LINE_CHARS
  const body = text.trimEnd()
  const kept = body.split('\n').slice(0, lines).join('\n')
  if (kept.length > max) return { text: `${kept.slice(0, max).trimEnd()}…`, clamped: true }
  return kept === body
    ? { text: body, clamped: false }
    : { text: `${kept.trimEnd()}…`, clamped: true }
}

/**
 * One drafted field as the gate shows it, by its own shape: a text with what
 * it was, a list with each item added, removed or kept, a proof plan as its
 * kinds and notes. A new feature's field marks nothing added. Pure.
 */
export function planGateFieldView(change: StoryPlanFieldChange, isNew = false): PlanGateFieldView {
  const base = { field: change.field, label: fieldLabel(change.field) }
  if (change.field === 'proofPlan') {
    const before = proofOf(change.before)
    const after = proofOf(change.after)
    const kinds = itemsOf(before.kinds, after.kinds, isNew)
    const notesChanged = (before.notes ?? '') !== (after.notes ?? '')
    const note = isNew
      ? ''
      : [
          countsNote(kinds),
          notesChanged && change.before !== undefined ? PLAN_GATE_CHANGES_COPY.notes : '',
        ]
          .filter(Boolean)
          .join(' · ')
    const kindsMoved = kinds.some((k) => k.sign !== 'kept')
    return {
      kind: 'proof',
      ...base,
      kinds,
      ...(!isNew && notesChanged && before.notes ? { notesBefore: before.notes } : {}),
      ...(after.notes ? { notesAfter: after.notes } : {}),
      note,
      preview:
        !isNew && !kindsMoved && after.notes ? planGateOneLine(after.notes) : itemsPreview(kinds),
    }
  }
  if (Array.isArray(change.after) || Array.isArray(change.before)) {
    const items = itemsOf(stringsOf(change.before), stringsOf(change.after), isNew)
    return {
      kind: 'list',
      ...base,
      items,
      note: isNew ? '' : countsNote(items),
      preview: itemsPreview(items),
    }
  }
  const after = textOf(change.after) ?? ''
  const before = isNew ? undefined : textOf(change.before)
  return {
    kind: 'text',
    ...base,
    ...(before !== undefined ? { before } : {}),
    after,
    long: planGateClamp(after).clamped || (before !== undefined && planGateClamp(before).clamped),
    note: before === undefined ? '' : planGateTextNote(before, after),
    preview: planGateOneLine(after),
  }
}

/** A story's drafted features as the gate shows them, each field by its own shape. Pure. */
export function planGateFeatureViews(
  changes: readonly StoryPlanFeatureChange[],
): PlanGateFeatureView[] {
  return changes.map((c) => ({
    featureId: c.featureId,
    title: c.title,
    mark: c.mark,
    fields: c.fields.map((f) => planGateFieldView(f, c.mark === 'new')),
  }))
}

/**
 * Whether a story's plan changes nothing: no feature added or changed, none
 * dropped and no spec change. Unknown, so false, when the changes were not read. Pure.
 */
export function planGateChangesNothing(
  view: Pick<StoryPlanGateView, 'spec' | 'features'>,
  changes: readonly PlanGateFeatureView[] | undefined,
): boolean {
  if (!changes || changes.length > 0 || view.spec.length > 0) return false
  return view.features.every((f) => f.mark === 'unchanged')
}

/**
 * The features the Changes layout lists: those the plan adds, changes or
 * drops, in story order, and any whose fields it drafted; what it keeps as it
 * is shows only in the summary's count. Pure.
 */
export function planGateChangedRows(
  rows: readonly StoryPlanFeatureRow[],
  changes: readonly Pick<PlanGateFeatureView, 'featureId'>[] | undefined,
): StoryPlanFeatureRow[] {
  const drafted = new Set((changes ?? []).map((c) => c.featureId))
  return rows.filter((row) => row.mark !== 'unchanged' || drafted.has(row.id))
}
