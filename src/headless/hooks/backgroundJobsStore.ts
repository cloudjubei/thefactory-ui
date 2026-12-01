import { cancelRunningBackgroundJob, readBackgroundJobs } from '../api/backgroundJobsApi'
import { errorStatus, extractErrorMessage } from '../api/errorMessage'
import type { WsClient } from '../api/WsClient'
import { backgroundJobOwnerKeyOf } from '../utils/backgroundJobRow'
import {
  BACKGROUND_JOB_DEFAULT_CANCEL_REASON,
  BACKGROUND_JOB_TEXT,
  BACKGROUND_JOB_UNKNOWN_ENTRY,
  BACKGROUND_JOBS_POLL_MS,
} from '../utils/backgroundJobRowConstants'
import type {
  BackgroundJobCancelState,
  BackgroundJobEntry,
  BackgroundJobView,
} from '../utils/backgroundJobRowTypes'

/**
 * The background jobs tool rows show, shared by every row: read once however
 * many rows hold a job, again while a held job runs, and when the socket comes
 * back. A job last read running that a read no longer lists is forgotten; one
 * that ended is kept, so its row still says how. A person's cancel shows at
 * once, is sent once however often it is pressed, and rolls back with why; a
 * read begun before a cancel was answered is passed over.
 */
export class BackgroundJobsStore {
  private readonly _ws: Pick<WsClient, 'onReconnect'>
  private readonly _now: () => number
  private readonly _pollMs: number
  private readonly _jobs = new Map<string, BackgroundJobView>()
  private readonly _readAt = new Map<string, number>()
  private readonly _seen = new Set<string>()
  private readonly _cancels = new Map<string, BackgroundJobCancelState>()
  private readonly _holders = new Map<string, number>()
  private readonly _listeners = new Set<() => void>()
  private readonly _shown = new Map<string, { key: unknown[]; entry: BackgroundJobEntry }>()
  private _reads = 0
  private _changedAt = 0
  private _reading: Promise<void> | undefined
  private _timer: ReturnType<typeof setTimeout> | undefined
  private _disconnect: (() => void) | undefined

  constructor(
    ws: Pick<WsClient, 'onReconnect'>,
    now: () => number = Date.now,
    pollMs: number = BACKGROUND_JOBS_POLL_MS,
  ) {
    this._ws = ws
    this._now = now
    this._pollMs = pollMs
  }

  private _tell(): void {
    for (const listener of [...this._listeners]) listener()
  }

  private _wantsPoll(): boolean {
    for (const jobId of this._holders.keys()) {
      if (this._jobs.get(jobId)?.status === 'running') return true
      if (this._cancels.get(jobId)?.phase === 'cancelling') return true
    }
    return false
  }

  private _schedule(): void {
    if (this._timer !== undefined) clearTimeout(this._timer)
    this._timer = undefined
    if (this._holders.size === 0 || !this._wantsPoll()) return
    this._timer = setTimeout(() => {
      this._timer = undefined
      void this.refresh()
    }, this._pollMs)
  }

  /** Hold a job for a row; returns the release. */
  retain = (jobId: string): (() => void) => {
    this._holders.set(jobId, (this._holders.get(jobId) ?? 0) + 1)
    if (this._disconnect === undefined) {
      this._disconnect = this._ws.onReconnect(() => void this.refresh())
    }
    if (!this._seen.has(jobId)) void this.refresh()
    else if (this._timer === undefined && this._reading === undefined) this._schedule()
    let released = false
    return () => {
      if (released) return
      released = true
      const left = (this._holders.get(jobId) ?? 1) - 1
      if (left > 0) this._holders.set(jobId, left)
      else this._holders.delete(jobId)
      if (this._holders.size > 0) return
      this._disconnect?.()
      this._disconnect = undefined
      this._schedule()
    }
  }

  listen = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => {
      this._listeners.delete(listener)
    }
  }

  /** One job as rows draw it — the same object until something of it changes. */
  snapshot = (jobId: string): BackgroundJobEntry => {
    const job = this._jobs.get(jobId)
    const readAtMs = this._readAt.get(jobId)
    const read = this._seen.has(jobId)
    const cancel = this._cancels.get(jobId)
    if (!job && !read && !cancel) return BACKGROUND_JOB_UNKNOWN_ENTRY
    const key = [job, readAtMs, read, cancel]
    const shown = this._shown.get(jobId)
    if (shown && shown.key.every((part, at) => part === key[at])) return shown.entry
    const entry: BackgroundJobEntry = { job, readAtMs, read, cancel }
    this._shown.set(jobId, { key, entry })
    return entry
  }

  /** Read the jobs again; a read already under way is the one answered. */
  refresh = (): Promise<void> => {
    if (this._reading) return this._reading
    const reading = this._read().finally(() => {
      this._reading = undefined
    })
    this._reading = reading
    return reading
  }

  private async _read(): Promise<void> {
    const read = ++this._reads
    const asked = new Set(this._holders.keys())
    let jobs: BackgroundJobView[]
    try {
      jobs = await readBackgroundJobs()
    } catch {
      this._schedule()
      return
    }
    if (read <= this._changedAt) {
      queueMicrotask(() => void this.refresh())
      return
    }
    const at = this._now()
    const listed = new Set<string>()
    for (const job of jobs) {
      listed.add(job.jobId)
      this._jobs.set(job.jobId, job)
      this._readAt.set(job.jobId, at)
    }
    for (const [jobId, job] of [...this._jobs]) {
      if (listed.has(jobId) || job.status !== 'running') continue
      this._jobs.delete(jobId)
      this._readAt.delete(jobId)
    }
    let again = false
    for (const jobId of this._holders.keys()) {
      if (asked.has(jobId) || listed.has(jobId)) this._seen.add(jobId)
      else again = true
    }
    this._tell()
    if (again) queueMicrotask(() => void this.refresh())
    else this._schedule()
  }

  /**
   * Cancel a running job for the person, with their reason (the default one
   * when they gave none): it reads as cancelling at once and is sent once.
   * Refused, it runs on with why; a job no owner has any more reads as ended.
   */
  cancel = async (jobId: string, reason: string): Promise<void> => {
    const held = this._cancels.get(jobId)
    if (held?.phase === 'cancelling' || held?.phase === 'already-ended') return
    const job = this._jobs.get(jobId)
    if (!job || job.status !== 'running') return
    const said = reason.trim() || BACKGROUND_JOB_DEFAULT_CANCEL_REASON
    this._cancels.set(jobId, { phase: 'cancelling', reason: said })
    this._tell()
    try {
      const outcome = await cancelRunningBackgroundJob(
        jobId,
        backgroundJobOwnerKeyOf(job.owner),
        said,
      )
      this._changedAt = this._reads
      if (outcome.job) {
        this._jobs.set(jobId, outcome.job)
        this._readAt.set(jobId, this._now())
      }
      if (outcome.outcome === 'cancelled') this._cancels.delete(jobId)
      else this._cancels.set(jobId, { phase: 'already-ended' })
      this._tell()
      this._schedule()
    } catch (err) {
      if (errorStatus(err) === 404) {
        this._changedAt = this._reads
        this._cancels.set(jobId, { phase: 'already-ended' })
        this._tell()
        void this.refresh()
        return
      }
      this._cancels.set(jobId, {
        phase: 'failed',
        reason: said,
        error: extractErrorMessage(err, BACKGROUND_JOB_TEXT.cancelFailed),
      })
      this._tell()
    }
  }
}
