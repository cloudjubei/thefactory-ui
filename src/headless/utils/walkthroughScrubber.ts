import { formatVideoTime } from 'thefactory-tools/utils'

import { WALKTHROUGH_BEAT_SLACK_SEC } from './walkthroughScrubberConstants'
import type {
  WalkthroughBeat,
  WalkthroughBeatMark,
  WalkthroughScrubber,
} from './walkthroughScrubberTypes'

type KeptBeat = { atSec: number; label: string; index: number }

function keptBeats(beats: readonly WalkthroughBeat[] | undefined): KeptBeat[] {
  if (!beats) return []
  const kept: KeptBeat[] = []
  beats.forEach((beat, index) => {
    const label = typeof beat?.label === 'string' ? beat.label.trim() : ''
    if (!label || !Number.isFinite(beat.atSec) || beat.atSec < 0) return
    kept.push({ atSec: beat.atSec, label, index })
  })
  kept.sort((a, b) => a.atSec - b.atSec || a.index - b.index)
  return kept
}

/** Where `atSec` sits on a bar of `durationSec`, as 0–100. Absent until the length is known. Pure. */
export function walkthroughScrubPercent(atSec: number, durationSec: number): number | undefined {
  if (!Number.isFinite(atSec) || !Number.isFinite(durationSec) || durationSec <= 0) return undefined
  return Math.min(100, Math.max(0, (atSec / durationSec) * 100))
}

/**
 * Seconds for a press at `ratio` (0–1) along the bar. A ratio that is not a
 * number is the start, so a layout that has not been measured cannot jump to
 * the end. Absent until the length is known. Pure.
 */
export function walkthroughScrubSeconds(ratio: number, durationSec: number): number | undefined {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return undefined
  const clamped = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0
  return clamped * durationSec
}

/**
 * One keyboard step along the bar: a second, or five with the large step.
 * Absent until the length is known. Pure.
 */
export function walkthroughScrubStep(
  atSec: number,
  durationSec: number,
  direction: -1 | 1,
  large: boolean,
): number | undefined {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return undefined
  const from = Number.isFinite(atSec) ? atSec : 0
  const step = large ? 5 : 1
  return Math.min(durationSec, Math.max(0, from + direction * step))
}

/**
 * The beats a recording filed, in time order, for the walkthrough scrubber.
 * Blank labels and times that are not a moment are left out — they were
 * refused at filing, and a stray one must not draw a mark. Absent when
 * nothing usable remains. Pure.
 */
export function walkthroughScrubber(
  beats: readonly WalkthroughBeat[] | undefined,
  atSec: number,
  durationSec: number,
): WalkthroughScrubber | undefined {
  const filed = keptBeats(beats)
  if (filed.length === 0) return undefined
  const playhead = Number.isFinite(atSec) ? Math.max(0, atSec) : 0
  let currentAt = -1
  filed.forEach((beat, index) => {
    if (beat.atSec <= playhead + WALKTHROUGH_BEAT_SLACK_SEC) currentAt = index
  })
  const marks: WalkthroughBeatMark[] = filed.map((beat, index) => {
    const percent = walkthroughScrubPercent(beat.atSec, durationSec)
    return {
      key: `${beat.index}-${beat.atSec}`,
      atSec: beat.atSec,
      label: beat.label,
      time: formatVideoTime(beat.atSec),
      ...(percent === undefined ? {} : { percent }),
      current: index === currentAt,
    }
  })
  const playheadPercent = walkthroughScrubPercent(playhead, durationSec)
  const known = playheadPercent !== undefined
  return {
    atSec: playhead,
    atTime: formatVideoTime(playhead),
    ...(known ? { durationSec, durationTime: formatVideoTime(durationSec), playheadPercent } : {}),
    marks,
    ...(currentAt >= 0 ? { current: marks[currentAt] } : {}),
  }
}
