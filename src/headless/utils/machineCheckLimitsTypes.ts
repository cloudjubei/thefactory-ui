import type { GetMachineCheckLimitsResponse } from '../api/generated'

/** The six limits checks keep to on this machine, each with its default and where it comes from. */
export type MachineCheckLimits = GetMachineCheckLimitsResponse

export type MachineCheckLimitKey = keyof MachineCheckLimits

export type MachineCheckLimit = MachineCheckLimits[MachineCheckLimitKey]

/** Saved in the app, from the server's environment, or this machine's default. */
export type MachineCheckLimitSource = MachineCheckLimit['source']

/** A save: a new value per limit, or `null` to drop the saved one. */
export type MachineCheckLimitsChange = Partial<Record<MachineCheckLimitKey, number | null>>

/** How one limit is read, entered and checked. */
export type MachineCheckLimitRule = {
  label: string
  /** What the field is entered in; empty when it is a plain count. */
  unit: string
  /** What follows a value when it is shown. */
  suffix: string
  /** What the limit does, in plain words. */
  what: string
  /** How many stored units one entered unit is. */
  scale: number
  /** The entered number must be whole. */
  whole: boolean
  /** The lowest number that may be entered. */
  min: number
  /** Whether `min` itself may be entered. */
  minAllowed: boolean
}

/** The section as the store holds it. */
export type MachineCheckLimitsState = {
  limits: MachineCheckLimits | null
  loading: boolean
  readError: string | null
  saveError: string | null
  /** What is typed per limit, until it is saved. */
  drafts: Partial<Record<MachineCheckLimitKey, string>>
  /** Limits whose save has not answered yet. */
  saving: Partial<Record<MachineCheckLimitKey, true>>
}

export type MachineCheckLimitInput = { value: number } | { error: string }

/** One limit as its row shows it. */
export type MachineCheckLimitRow = {
  key: MachineCheckLimitKey
  label: string
  /** The label with its unit, for the field. */
  fieldLabel: string
  what: string
  /** What the field shows. */
  text: string
  /** The value in effect, with its unit. */
  valueText: string
  source: MachineCheckLimitSource
  /** Where the value comes from and what the default is. */
  sourceText: string
  /** Why the typed value cannot be saved. */
  error?: string
  dirty: boolean
  saving: boolean
  canSave: boolean
  /** A saved value can be dropped to go back to the default. */
  canReset: boolean
}

/** The section as a panel draws it. */
export type MachineCheckLimitsView = {
  rows: MachineCheckLimitRow[]
  loading: boolean
  readError: string | null
  saveError: string | null
}
