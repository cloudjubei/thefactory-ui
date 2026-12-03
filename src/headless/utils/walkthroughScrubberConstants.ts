/**
 * A playhead this close to a beat has reached it, so one frame's timing still
 * lands on the mark rather than the moment before it.
 */
export const WALKTHROUGH_BEAT_SLACK_SEC = 0.05

export const WALKTHROUGH_SCRUBBER_TEXT = {
  beats: 'Recording beats',
  scrubber: 'Recording scrubber',
  playFrom: (time: string, label: string) => `Play from ${time}: ${label}`,
  position: (at: string, duration: string, label?: string) =>
    label ? `${at} of ${duration}, ${label}` : `${at} of ${duration}`,
} as const
