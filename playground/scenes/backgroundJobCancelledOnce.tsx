import { useEffect, useRef } from 'react'
import { useBackgroundJob } from 'thefactory-ui/headless'
import { BG_CANCEL_REASON } from './backgroundJobFixtures'

/**
 * Cancels the job once it reads running, as the person's Cancel then Cancel
 * job would: the state is about what the row shows right after.
 */
export function CancelledOnce({ jobId }: { jobId: string }) {
  const { entry, cancel } = useBackgroundJob(jobId)
  const sent = useRef(false)
  const running = entry.job?.status === 'running'
  useEffect(() => {
    if (!running || sent.current) return
    sent.current = true
    cancel(BG_CANCEL_REASON)
  }, [running, cancel])
  return null
}
