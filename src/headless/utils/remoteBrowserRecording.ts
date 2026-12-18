import { recordingPillOf, reportClock } from './reportIssue'
import type { RecordingPillView } from './reportIssueTypes'
import {
  REMOTE_BROWSER_LOCAL_ADDRESS_CODE,
  REMOTE_BROWSER_RECORDING_CAP_SLACK_SEC,
  REMOTE_BROWSER_RECORDING_WARN_LEFT_MS,
  REMOTE_BROWSER_TEXT,
} from './remoteBrowserConstants'
import type { AppPointingRecording } from './appNotesTypes'
import type { RemoteBrowserRecording, RemoteBrowserState } from './remoteBrowserTypes'

/**
 * The timer chip while a page is recorded: the time run of the cap over a thin line, amber and
 * counting down in the last minute; nothing while not recording. Pure.
 */
export function remoteBrowserRecordingPill(
  recording: RemoteBrowserRecording,
  nowMs: number,
): RecordingPillView | null {
  if (recording.phase !== 'recording' || recording.startedAtMs === null) return null
  const maxMs = recording.maxSec * 1000
  const elapsedMs = Math.min(maxMs, Math.max(0, nowMs - recording.startedAtMs))
  return recordingPillOf(elapsedMs, maxMs, REMOTE_BROWSER_RECORDING_WARN_LEFT_MS)
}

/** The line under the bar once a recording stopped by itself at its cap; nothing otherwise. Pure. */
export function remoteBrowserRecordingNotice(recording: RemoteBrowserRecording): string | null {
  return recording.phase === 'idle' && recording.capped
    ? REMOTE_BROWSER_TEXT.capped(reportClock(recording.maxSec * 1000))
    : null
}

/**
 * What the pointing bar offers for recording the page shown, wide and on a phone alike: Record while
 * a page is shown, none records and no local address waits to be allowed, and why the last
 * recording stopped by itself. Pure.
 */
export function remoteBrowserBarRecording(
  state: Pick<RemoteBrowserState, 'shownId' | 'recording' | 'localAddress'>,
  onRecord: () => void,
): AppPointingRecording {
  const notice = remoteBrowserRecordingNotice(state.recording)
  const offered = state.shownId && state.recording.phase === 'idle' && !state.localAddress
  return {
    ...(offered ? { onRecord } : {}),
    ...(notice ? { notice } : {}),
  }
}

/** A clip that ran to within a second of its cap stopped by itself at it. Pure. */
export function remoteBrowserRecordingCapped(durationSec: number, maxSec: number): boolean {
  return durationSec >= maxSec - REMOTE_BROWSER_RECORDING_CAP_SLACK_SEC
}

/** The host of a local address the backend refused to open, or nothing for any other failure. Pure. */
export function remoteBrowserLocalRefusalOf(err: unknown): { host: string } | null {
  const data = (err as { response?: { data?: { code?: unknown; host?: unknown } } } | null)
    ?.response?.data
  return data?.code === REMOTE_BROWSER_LOCAL_ADDRESS_CODE && typeof data.host === 'string'
    ? { host: data.host }
    : null
}
