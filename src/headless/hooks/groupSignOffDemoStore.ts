import type { ProcessDecisionClient, ProcessGroupDemoView } from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import {
  buildGroupSignOffDemo,
  deleteGroupSignOffDemo,
  readGroupSignOffDemo,
  rebuildGroupSignOffDemo,
  stopGroupSignOffDemo,
} from '../api/groupSignOffDemoApi'
import {
  groupSignOffDemoAsked,
  groupSignOffDemoDraft,
  groupSignOffDemoRebuilding,
  groupSignOffDemoStopped,
} from '../utils/groupSignOffDemo'
import { GROUP_SIGN_OFF_DEMO_TEXT } from '../utils/groupSignOffDemoConstants'
import type {
  GroupSignOffDemoData,
  GroupSignOffDemoRepo,
  GroupSignOffDemoState,
} from '../utils/groupSignOffDemoTypes'

const EMPTY: GroupSignOffDemoState = {
  data: undefined,
  editing: false,
  draft: { note: '', legIds: [] },
  acting: undefined,
  error: null,
}

/**
 * One group run's demo card: the demo read on every update, the ask being
 * written, and each action shown at once — rolled back, with why, when the
 * server refuses it.
 */
export class GroupSignOffDemoStore {
  private _state: GroupSignOffDemoState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _groupRunId: string
  private readonly _client: () => ProcessDecisionClient
  private readonly _now: () => number
  private _repos: readonly GroupSignOffDemoRepo[] = []
  private _version = 0

  constructor(
    groupRunId: string,
    client: () => ProcessDecisionClient,
    now: () => number = Date.now,
  ) {
    this._groupRunId = groupRunId
    this._client = client
    this._now = now
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): GroupSignOffDemoState => this._state

  private _set(patch: Partial<GroupSignOffDemoState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  /** The repos the ask offers; an untouched ask ticks them all. */
  setRepos = (repos: readonly GroupSignOffDemoRepo[]): void => {
    const fresh = this._state.draft.legIds.length === 0 && !this._state.draft.note
    this._repos = repos
    if (fresh) this._set({ draft: groupSignOffDemoDraft(repos) })
  }

  refresh = async (): Promise<void> => {
    const version = this._version
    try {
      const data = await readGroupSignOffDemo(this._groupRunId)
      if (version === this._version) this._set({ data })
    } catch (err) {
      if (version === this._version) {
        this._set({ error: extractErrorMessage(err, GROUP_SIGN_OFF_DEMO_TEXT.readFailed) })
      }
    }
  }

  setNote = (note: string): void => this._set({ draft: { ...this._state.draft, note } })

  toggleRepo = (legId: string): void => {
    const { legIds } = this._state.draft
    this._set({
      draft: {
        ...this._state.draft,
        legIds: legIds.includes(legId)
          ? legIds.filter((id) => id !== legId)
          : this._repos.map((r) => r.legId).filter((id) => id === legId || legIds.includes(id)),
      },
    })
  }

  /** Change the demo: the ask opens over it, written as it was. */
  startChange = (): void =>
    this._set({ editing: true, draft: groupSignOffDemoDraft(this._repos, this._state.data?.demo) })

  cancelChange = (): void => this._set({ editing: false })

  private async _act(
    acting: NonNullable<GroupSignOffDemoState['acting']>,
    shown: ProcessGroupDemoView | undefined,
    send: () => Promise<GroupSignOffDemoData>,
    patch: Partial<GroupSignOffDemoState> = {},
  ): Promise<boolean> {
    if (this._state.acting) return false
    const before = this._state
    this._version += 1
    this._set({
      ...patch,
      acting,
      error: null,
      data: { canBuild: shown?.state !== 'building', ...(shown ? { demo: shown } : {}) },
    })
    try {
      const data = await send()
      this._version += 1
      this._set({ data, acting: undefined })
      return true
    } catch (err) {
      this._set({
        data: before.data,
        editing: before.editing,
        acting: undefined,
        error: extractErrorMessage(err, GROUP_SIGN_OFF_DEMO_TEXT.actFailed),
      })
      return false
    }
  }

  build = (): Promise<boolean> => {
    const { draft } = this._state
    if (!draft.note.trim() || draft.legIds.length === 0) return Promise.resolve(false)
    return this._act(
      'build',
      groupSignOffDemoAsked(draft, this._repos, this._groupRunId, this._now()),
      () =>
        buildGroupSignOffDemo(this._groupRunId, {
          note: draft.note.trim(),
          legIds: draft.legIds,
          decidedVia: this._client(),
        }),
      { editing: false },
    )
  }

  rebuild = (): Promise<boolean> => {
    const demo = this._state.data?.demo
    if (!demo) return Promise.resolve(false)
    return this._act('rebuild', groupSignOffDemoRebuilding(demo, this._now()), () =>
      rebuildGroupSignOffDemo(this._groupRunId),
    )
  }

  stop = (): Promise<boolean> => {
    const demo = this._state.data?.demo
    if (!demo) return Promise.resolve(false)
    return this._act('stop', groupSignOffDemoStopped(demo), () =>
      stopGroupSignOffDemo(this._groupRunId),
    )
  }

  remove = (): Promise<boolean> => {
    if (!this._state.data?.demo) return Promise.resolve(false)
    return this._act('delete', undefined, () => deleteGroupSignOffDemo(this._groupRunId), {
      editing: false,
      draft: groupSignOffDemoDraft(this._repos),
    })
  }
}
