/** What a recording files on `beats`: seconds in, and a short label. */
export type WalkthroughBeat = { atSec: number; label: string }

/** One filed moment, as the walkthrough scrubber draws it. */
export type WalkthroughBeatMark = {
  /** Stable for a recording's beats: the filed order, then the time. */
  key: string
  atSec: number
  label: string
  /** `atSec` as the player says it: "01:23". */
  time: string
  /** 0–100 along the bar. Absent until the recording's length is known. */
  percent?: number
  /** The playhead has reached this moment and not a later one. */
  current: boolean
}

/** A recording's beats laid out for the scrubber. Absent when none were filed. */
export type WalkthroughScrubber = {
  /** Where the playhead is, clamped to the start. */
  atSec: number
  atTime: string
  /** Known only once the player has reported a length. */
  durationSec?: number
  durationTime?: string
  /** 0–100. Absent with the length. */
  playheadPercent?: number
  marks: WalkthroughBeatMark[]
  /** The mark `current` is true on, when the playhead has reached one. */
  current?: WalkthroughBeatMark
}
