import type { ProjectChecksSelectionMode } from 'thefactory-tools/types'

/** One check a checks step can name. */
export type ProcessChecksPickOption = {
  id: string
  picked: boolean
  /** Named on the step, but the project's scan has no such check: a save refuses it. */
  unknown: boolean
}

/** How a checks step picks its checks, as the editor draws it. */
export type ProcessChecksPickerView = {
  mode: ProjectChecksSelectionMode
  /** The mode names checks, so the picks are shown. */
  naming: boolean
  options: ProcessChecksPickOption[]
  /** What the person should know about the picks: none named, none scanned, or an unknown one. */
  hint?: string
}

/** Where a process step's process comes from: an id it names, or a launch's text input. */
export type ProcessStepSource = 'fixed' | 'input'

/** A process's spend cap field: what it shows, and why that is no cap. */
export type ProcessSpendCapFieldView = {
  text: string
  error?: string
}

/** One choice of a picker. */
export type ProcessPickChoice = { value: string; label: string }
