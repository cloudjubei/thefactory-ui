import type { MachineToolsOwner } from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'

/** The project or group whose tools a Tools tab shows. */
export type MachineToolsSettingsOwner = MachineToolsOwner

/** Where one update stands, as its dialog shows it. */
export type MachineToolFlowStep =
  | 'confirm'
  | 'waiting'
  | 'updating'
  | 'checking'
  | 'done'
  | 'failed'

/** A soft status pill. */
export interface MachineToolChip {
  label: string
  tone: ProcessStatusTone
}

/** One row of the Tools tab. */
export interface MachineToolRowView {
  toolId: string
  name: string
  why: string
  /** `have → needed`, or just what this Mac has. */
  version: string
  chip: MachineToolChip
  /** The projects that use it, on a group's tab. */
  usedBy?: string
  /** The button that opens the update, when the row can update or one is going. */
  actionLabel?: string
  /** What to do when it cannot be updated from here. */
  hint?: string
}

/** One check that ran again after an update. */
export interface MachineToolFlowCheck {
  label: string
  passed: boolean
  summary: string
}

/** What the update dialog shows at one step. */
export interface MachineToolFlowView {
  step: MachineToolFlowStep
  title: string
  chip?: MachineToolChip
  /** The headline beside the chip, or alone. */
  status?: string
  lines: string[]
  /** The command a command update runs. */
  command?: string
  /** What a command update downloads against the free disk, e.g. `Download 62.8 MB · 120 GB free on this Mac`. */
  disk?: string
  /** How much more to free before the update can start, while the disk is too small. */
  diskShort?: string
  /** How far a command update is. */
  percent?: number
  /** The last line a command update printed. */
  lastLine?: string
  checks: MachineToolFlowCheck[]
  primaryLabel?: string
  /** The primary button is shown but held, while the disk is too small. */
  primaryDisabled?: boolean
  secondaryLabel: string
}
