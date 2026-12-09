import { getMachineCheckLimits, putMachineCheckLimits } from '../api/generated'
import { extractErrorMessage } from '../api/errorMessage'
import {
  machineCheckLimitsAfterReset,
  machineCheckLimitsAfterSave,
  parseMachineCheckLimit,
} from '../utils/machineCheckLimits'
import {
  MACHINE_CHECK_LIMIT_KEYS,
  MACHINE_CHECK_LIMIT_RULES,
  MACHINE_CHECK_LIMITS_COPY,
} from '../utils/machineCheckLimitsConstants'
import type {
  MachineCheckLimitKey,
  MachineCheckLimits,
  MachineCheckLimitsState,
} from '../utils/machineCheckLimitsTypes'

const START: MachineCheckLimitsState = {
  limits: null,
  loading: true,
  readError: null,
  saveError: null,
  drafts: {},
  saving: {},
}

const without = <T extends object>(record: T, key: keyof T): T => {
  const { [key]: _dropped, ...rest } = record
  return rest as T
}

/**
 * The machine's check limits: read, typed into, saved and reset. A save or a
 * reset shows at once and goes back to what the server last held, saying why,
 * when the server refuses it. Answers to older saves of a limit never undo a
 * newer one.
 */
export class MachineCheckLimitsStore {
  private _state: MachineCheckLimitsState = START
  private _held: MachineCheckLimits | null = null
  private _reading: Promise<void> | undefined
  private readonly _latest = new Map<MachineCheckLimitKey, number>()
  private readonly _listeners = new Set<() => void>()

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): MachineCheckLimitsState => this._state

  private _set(patch: Partial<MachineCheckLimitsState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  private _shownFrom(
    held: MachineCheckLimits,
    saving: MachineCheckLimitsState['saving'],
  ): MachineCheckLimits {
    const shown = this._state.limits
    if (!shown) return held
    const next = { ...held }
    for (const key of MACHINE_CHECK_LIMIT_KEYS) {
      if (saving[key]) Object.assign(next, { [key]: shown[key] })
    }
    return next
  }

  refresh = (): Promise<void> => {
    this._reading ??= getMachineCheckLimits({ throwOnError: true })
      .then(
        ({ data }) => {
          this._held = data
          this._set({ limits: this._shownFrom(data, this._state.saving), readError: null })
        },
        (err: unknown) =>
          this._set({ readError: extractErrorMessage(err, MACHINE_CHECK_LIMITS_COPY.readFailed) }),
      )
      .finally(() => {
        this._reading = undefined
        this._set({ loading: false })
      })
    return this._reading
  }

  setDraft = (key: MachineCheckLimitKey, text: string): void => {
    this._set({ drafts: { ...this._state.drafts, [key]: text } })
  }

  /** Saves what is typed for a limit. Resolves `false` when nothing could be saved or the server refused it. */
  save = (key: MachineCheckLimitKey): Promise<boolean> => {
    const limits = this._state.limits
    const draft = this._state.drafts[key]
    if (!limits || draft === undefined) return Promise.resolve(false)
    const parsed = parseMachineCheckLimit(key, draft)
    if ('error' in parsed) return Promise.resolve(false)
    if (parsed.value === limits[key].value) {
      this._set({ drafts: without(this._state.drafts, key) })
      return Promise.resolve(true)
    }
    return this._change(key, parsed.value, machineCheckLimitsAfterSave(limits, key, parsed.value))
  }

  /** Drops a limit's saved value, so the environment's or the default applies. */
  reset = (key: MachineCheckLimitKey): Promise<boolean> => {
    const limits = this._state.limits
    if (!limits || limits[key].source !== 'saved') return Promise.resolve(false)
    return this._change(key, null, machineCheckLimitsAfterReset(limits, key))
  }

  private async _change(
    key: MachineCheckLimitKey,
    value: number | null,
    shown: MachineCheckLimits,
  ): Promise<boolean> {
    const turn = (this._latest.get(key) ?? 0) + 1
    this._latest.set(key, turn)
    this._set({
      limits: shown,
      drafts: without(this._state.drafts, key),
      saving: { ...this._state.saving, [key]: true },
      saveError: null,
    })
    try {
      const { data } = await putMachineCheckLimits({ body: { [key]: value }, throwOnError: true })
      this._held = data
      if (this._latest.get(key) !== turn) return true
      const saving = without(this._state.saving, key)
      this._set({ limits: this._shownFrom(data, saving), saving })
      return true
    } catch (err) {
      if (this._latest.get(key) !== turn) return false
      const current = this._state.limits
      const held = this._held
      this._set({
        ...(current && held ? { limits: { ...current, [key]: held[key] } } : {}),
        saving: without(this._state.saving, key),
        saveError: MACHINE_CHECK_LIMITS_COPY.saveFailed(
          MACHINE_CHECK_LIMIT_RULES[key].label,
          extractErrorMessage(err, MACHINE_CHECK_LIMITS_COPY.saveFailedWhy),
        ),
      })
      return false
    }
  }
}
