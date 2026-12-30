import type { BranchCleanUpInput } from 'thefactory-tools/types'
import { confirmBranchCleanUp, readBranchCleanUp } from '../api/branchCleanUpApi'
import { extractErrorMessage } from '../api/errorMessage'
import { BRANCH_CLEAN_UP_COPY } from '../utils/branchCleanUpConstants'
import type { BranchCleanUpState } from '../utils/branchCleanUpTypes'
import { isBranchCleanUpDrawn } from '../utils/branchCleanUpUtils'

const OFF: BranchCleanUpState = { active: false, waiting: false }

/**
 * One project's first branch clean-up in its Settings: its list, read once per
 * base branch, and the confirmation — shown done at once, and put back with why
 * when it is refused. A project whose setting was already on is read quietly:
 * most were confirmed long ago and have nothing to show.
 */
export class BranchCleanUpStore {
  private _state: BranchCleanUpState = OFF
  private readonly _listeners = new Set<() => void>()
  private readonly _projectId: string
  private _wasOff = false
  private _turningOff = false
  private _readFor: string | undefined
  private _turn = 0

  constructor(projectId: string) {
    this._projectId = projectId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): BranchCleanUpState => this._state

  private _set(state: BranchCleanUpState): void {
    this._state = state
    for (const listener of this._listeners) listener()
  }

  private _clear(): void {
    this._turn += 1
    this._readFor = undefined
    this._wasOff = true
    this._set(OFF)
  }

  /** Follow the setting. Switched off, everything read is dropped, unless it is still being saved. */
  follow = (on: boolean): void => {
    if (on) {
      if (!this._state.active) this._set({ ...OFF, active: true, waiting: this._wasOff })
      return
    }
    if (!this._turningOff) this._clear()
  }

  /** Read the list for this base branch, unless it was, or there is nothing left to confirm. */
  read = async (base: string): Promise<void> => {
    const { active, confirmed, list } = this._state
    if (!active || confirmed || (list?.confirmed && !list.problem) || this._readFor === base) return
    const shown = list !== undefined || this._state.readError !== undefined
    await this._read(base, this._state.waiting || shown)
  }

  /** Read the list again after it could not be. */
  retry = (): Promise<void> => this._read(this._readFor ?? '', true)

  private async _read(base: string, waiting: boolean, error?: string): Promise<void> {
    const turn = ++this._turn
    const { list: before, paused: still } = this._state
    const paused = before?.confirmed ? before.problem : still
    const pausedBy = paused ? { paused } : {}
    const why = error ? { error } : {}
    this._readFor = base
    this._set({ active: true, waiting, ...pausedBy, ...why })
    try {
      const list = await readBranchCleanUp(this._projectId)
      if (turn === this._turn) this._set({ active: true, waiting, list, ...why })
    } catch (err) {
      if (turn !== this._turn) return
      const readError = extractErrorMessage(err, BRANCH_CLEAN_UP_COPY.readFailed)
      this._set({ active: true, waiting, ...pausedBy, readError })
    }
  }

  /**
   * Confirm the branches the person saw, and only those: said done at once, and
   * shown again with why when refused. A list that changed since it was drawn is
   * read afresh instead, and nothing is sent.
   */
  confirm = async (drawn: BranchCleanUpInput['branches']): Promise<void> => {
    const { list, confirmed, active } = this._state
    if (!active || !list || list.problem || confirmed) return
    if (!isBranchCleanUpDrawn(drawn, list.remove)) {
      await this._read(this._readFor ?? '', true, BRANCH_CLEAN_UP_COPY.changed)
      return
    }
    const turn = ++this._turn
    const { error: _cleared, ...before } = this._state
    const asked = drawn.length
    this._set({ ...before, confirmed: { asked } })
    try {
      const result = await confirmBranchCleanUp(this._projectId, { branches: drawn })
      if (turn === this._turn) this._set({ ...before, confirmed: { asked, result } })
    } catch (err) {
      if (turn !== this._turn) return
      const error = extractErrorMessage(err, BRANCH_CLEAN_UP_COPY.confirmFailed)
      this._set({ ...before, error })
    }
  }

  /** Turn the setting off through `save`; the card stays as it was, with why, when it is refused. */
  turnOff = async (save: () => Promise<void>): Promise<void> => {
    if (this._turningOff) return
    this._turningOff = true
    try {
      await save()
      this._turningOff = false
      this._clear()
    } catch (err) {
      this._turningOff = false
      const error = extractErrorMessage(err, BRANCH_CLEAN_UP_COPY.turnOffFailed)
      this._set({ ...this._state, error })
    }
  }
}
