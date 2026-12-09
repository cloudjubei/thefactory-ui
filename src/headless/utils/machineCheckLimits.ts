import {
  MACHINE_CHECK_LIMIT_KEYS,
  MACHINE_CHECK_LIMIT_RULES,
  MACHINE_CHECK_LIMIT_SOURCE_TEXT,
  MACHINE_CHECK_LIMITS_COPY,
} from './machineCheckLimitsConstants'
import type {
  MachineCheckLimitInput,
  MachineCheckLimitKey,
  MachineCheckLimitRow,
  MachineCheckLimits,
  MachineCheckLimitsState,
  MachineCheckLimitsView,
} from './machineCheckLimitsTypes'

const plain = (n: number): string => String(Math.round(n * 100) / 100)

const THOUSANDS = /^\d{1,3}(,\d{3})+$/

function normalisedEntry(whole: boolean, text: string): string {
  const trimmed = text.trim()
  if (!whole) return trimmed.replace(',', '.')
  return THOUSANDS.test(trimmed) ? trimmed.replaceAll(',', '') : trimmed
}

/** A stored value as it is entered: in the limit's own unit, at most two decimals. */
export function machineCheckLimitText(key: MachineCheckLimitKey, stored: number): string {
  return plain(stored / MACHINE_CHECK_LIMIT_RULES[key].scale)
}

/** A stored value with its unit, as the section shows it. */
export function machineCheckLimitValueText(key: MachineCheckLimitKey, stored: number): string {
  return `${machineCheckLimitText(key, stored)}${MACHINE_CHECK_LIMIT_RULES[key].suffix}`
}

/** Where a limit's value comes from, and its default when that is not what is in effect. */
export function machineCheckLimitSourceText(
  key: MachineCheckLimitKey,
  limits: MachineCheckLimits,
): string {
  const { source, default: fallback } = limits[key]
  const where = MACHINE_CHECK_LIMIT_SOURCE_TEXT[source]
  if (source === 'default') return where
  return `${where} · ${MACHINE_CHECK_LIMITS_COPY.defaultIs(machineCheckLimitValueText(key, fallback))}`
}

/**
 * What was typed, read as the value to save in stored units, or why it cannot
 * be saved. A comma is a decimal comma for fractional limits; for whole-number
 * limits it is taken only as a thousands separator (16,000), anything else
 * with a comma is not a number.
 */
export function parseMachineCheckLimit(
  key: MachineCheckLimitKey,
  text: string,
): MachineCheckLimitInput {
  const { whole, min, minAllowed, scale } = MACHINE_CHECK_LIMIT_RULES[key]
  const trimmed = normalisedEntry(whole, text)
  if (!trimmed) return { error: MACHINE_CHECK_LIMITS_COPY.empty }
  const entered = Number(trimmed)
  if (!Number.isFinite(entered)) return { error: MACHINE_CHECK_LIMITS_COPY.notANumber }
  const minText = plain(min)
  if (whole && (!Number.isInteger(entered) || entered < min))
    return { error: MACHINE_CHECK_LIMITS_COPY.wholeAtLeast(minText) }
  if (minAllowed && entered < min) return { error: MACHINE_CHECK_LIMITS_COPY.atLeast(minText) }
  if (!minAllowed && entered <= min) return { error: MACHINE_CHECK_LIMITS_COPY.above(minText) }
  return { value: scale === 1 ? entered : Math.round(entered * scale) }
}

/** The limits as they show the moment a value is saved, before the server answers. */
export function machineCheckLimitsAfterSave(
  limits: MachineCheckLimits,
  key: MachineCheckLimitKey,
  value: number,
): MachineCheckLimits {
  return { ...limits, [key]: { ...limits[key], value, source: 'saved' } }
}

/**
 * The limits as they show the moment a saved value is cleared, before the
 * server answers: the default, until the answer says the environment sets one.
 * The environment's value is not known here, so the section's copy promises
 * only that the saved value goes, not which value follows.
 */
export function machineCheckLimitsAfterReset(
  limits: MachineCheckLimits,
  key: MachineCheckLimitKey,
): MachineCheckLimits {
  return { ...limits, [key]: { ...limits[key], value: limits[key].default, source: 'default' } }
}

function row(
  key: MachineCheckLimitKey,
  limits: MachineCheckLimits,
  state: MachineCheckLimitsState,
): MachineCheckLimitRow {
  const rule = MACHINE_CHECK_LIMIT_RULES[key]
  const limit = limits[key]
  const shown = machineCheckLimitText(key, limit.value)
  const draft = state.drafts[key]
  const text = draft ?? shown
  const parsed = draft === undefined ? undefined : parseMachineCheckLimit(key, draft)
  const error = parsed && 'error' in parsed ? parsed.error : undefined
  const dirty = parsed !== undefined && 'value' in parsed && parsed.value !== limit.value
  const saving = state.saving[key] === true
  return {
    key,
    label: rule.label,
    fieldLabel: rule.unit ? `${rule.label} (${rule.unit})` : rule.label,
    what: rule.what,
    text,
    valueText: machineCheckLimitValueText(key, limit.value),
    source: limit.source,
    sourceText: machineCheckLimitSourceText(key, limits),
    ...(error ? { error } : {}),
    dirty,
    saving,
    canSave: dirty && !saving,
    canReset: limit.source === 'saved' && !saving,
  }
}

/** The section as a panel draws it: one row per limit once they are read. */
export function machineCheckLimitsView(state: MachineCheckLimitsState): MachineCheckLimitsView {
  const { limits, loading, readError, saveError } = state
  return {
    rows: limits ? MACHINE_CHECK_LIMIT_KEYS.map((key) => row(key, limits, state)) : [],
    loading,
    readError,
    saveError,
  }
}
