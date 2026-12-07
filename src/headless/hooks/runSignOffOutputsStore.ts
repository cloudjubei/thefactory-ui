import { readRunSignOffOutputs } from '../api/signOffOutputApi'
import type { SignOffOutputsData, SignOffOutputsState } from '../utils/groupSignOffTypes'
import { SIGN_OFF_OUTPUTS_EMPTY, SignOffOutputsStore } from './signOffOutputsStore'

/** A single run's outputs at its own sign-off, kept as a group run's are. */
export class RunSignOffOutputsStore extends SignOffOutputsStore<
  SignOffOutputsData,
  SignOffOutputsState
> {
  private readonly _runId: string

  constructor(runId: string) {
    super({ kind: 'run', runId }, SIGN_OFF_OUTPUTS_EMPTY)
    this._runId = runId
  }

  protected _readView(): Promise<SignOffOutputsData> {
    return readRunSignOffOutputs(this._runId)
  }
}
