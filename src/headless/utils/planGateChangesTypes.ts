import type { StoryPlanFeatureField } from 'thefactory-tools/types'

import type { GroupPlanView } from './groupPlanGateTypes'

/** A feature a story's plan adds or changes, each drafted field before and after, as the group plan route returns it. */
export type PlanGateFeatureChange = NonNullable<
  GroupPlanView['legs'][number]['featureChanges']
>[number]

/** One drafted field of a feature: the story's value, when it has one, and the drafted one. */
export type PlanGateFieldChange = PlanGateFeatureChange['fields'][number]

/** What the plan does to one item of a list field: adds it, removes it, or keeps it. */
export type PlanGateItemSign = 'added' | 'removed' | 'kept'

/** One item of a list field, or one proof kind, with what the plan does to it. */
export type PlanGateItem = { text: string; sign: PlanGateItemSign }

type PlanGateFieldBase = {
  field: StoryPlanFeatureField
  label: string
  /** What changed, in a few words: Formatting only, +12 words, +2 −1; empty on a new feature. */
  note: string
  /** The start of what the field says now, on one line. */
  preview: string
}

/** A text field: what it was, when it was anything, and what it is now. */
export type PlanGateTextField = PlanGateFieldBase & {
  kind: 'text'
  before?: string
  after: string
  /** Either side is clamped until Show more. */
  long: boolean
}

/** A list field (context files, blockers): every item, added, removed or kept. */
export type PlanGateListField = PlanGateFieldBase & {
  kind: 'list'
  items: PlanGateItem[]
}

/** A proof plan: its kinds, added, removed or kept, and its notes before and after. */
export type PlanGateProofField = PlanGateFieldBase & {
  kind: 'proof'
  kinds: PlanGateItem[]
  /** The notes it had, when the plan changes them. */
  notesBefore?: string
  notesAfter?: string
}

/** One drafted field as the plan gate shows it, by its own shape: never JSON. */
export type PlanGateFieldView = PlanGateTextField | PlanGateListField | PlanGateProofField

/** A feature the plan adds or changes, with each field it drafts. */
export type PlanGateFeatureView = {
  featureId: string
  title: string
  mark: PlanGateFeatureChange['mark']
  fields: PlanGateFieldView[]
}

/** A text cut to its first lines for the gate, and whether anything was cut. */
export type PlanGateClamp = { text: string; clamped: boolean }

/** One drafted field of one feature, as the gate opens it. */
export type PlanGateOpenField = { featureId: string; field: string }
