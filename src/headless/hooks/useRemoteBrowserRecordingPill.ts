import { useEffect, useState } from 'react'
import { REMOTE_BROWSER_RECORDING_TICK_MS } from '../utils/remoteBrowserConstants'
import { remoteBrowserRecordingPill } from '../utils/remoteBrowserRecording'
import type { RecordingPillView } from '../utils/reportIssueTypes'
import type { RemoteBrowserRecording } from '../utils/remoteBrowserTypes'

/** The timer chip of a page being recorded, its clock moving while it records; none otherwise. */
export function useRemoteBrowserRecordingPill(
  recording: RemoteBrowserRecording,
): RecordingPillView | null {
  const [now, setNow] = useState(() => Date.now())
  const on = recording.phase === 'recording'
  useEffect(() => {
    if (!on) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), REMOTE_BROWSER_RECORDING_TICK_MS)
    return () => clearInterval(timer)
  }, [on])
  return remoteBrowserRecordingPill(recording, now)
}
