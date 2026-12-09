import { describe, expect, it } from 'vitest'
import { STORY_STATUSES } from 'thefactory-tools/constants'

import {
  SETTABLE_STATUS_ORDER,
  STATUS_LABELS,
  STATUS_ORDER,
  STORY_STATUS_ORDER,
  isStoryStatus,
  statusKey,
  statusLabel,
  statusSettableFrom,
} from './status'

describe('status vocabulary', () => {
  it('shows reviewable in the review palette, labelled for what it is', () => {
    expect(statusKey('reviewable')).toBe('review')
    expect(statusLabel('reviewable')).toBe('Reviewable')
  })

  it('keeps done green and in progress working, so verified work never reads as done', () => {
    expect(statusKey('done')).toBe('done')
    expect(statusKey('in_progress')).toBe('working')
    expect(statusKey('reviewable')).not.toBe(statusKey('done'))
  })

  it('labels in-progress work plainly as Working', () => {
    expect(statusLabel('in_progress')).toBe('Working')
  })

  it('orders the lifecycle as it runs: pending, working, reviewable, done, then the set-asides', () => {
    expect(STATUS_ORDER).toEqual([
      'pending',
      'in_progress',
      'reviewable',
      'done',
      'deferred',
      'blocked',
      'moved',
    ])
  })

  it('leaves moved out of the statuses a story itself takes', () => {
    expect(STORY_STATUS_ORDER).toEqual(STATUS_ORDER.filter((s) => s !== 'moved'))
  })

  it('shows a moved feature as Moved in the accent tone', () => {
    expect(statusLabel('moved')).toBe('Moved')
    expect(statusKey('moved')).toBe('accent')
  })

  it('labels and orders every status the SDK stores', () => {
    expect([...STATUS_ORDER].sort()).toEqual([...STORY_STATUSES].sort())
    for (const status of STORY_STATUSES) expect(STATUS_LABELS[status]).toBeTruthy()
  })

  it('never offers a person the statuses only the process or a move sets', () => {
    expect(SETTABLE_STATUS_ORDER).toEqual(['pending', 'done', 'deferred', 'blocked'])
    expect(SETTABLE_STATUS_ORDER).not.toContain('moved')
  })

  it('lets a person change any status but moved, which only a move sets', () => {
    expect(statusSettableFrom('moved')).toBe(false)
    for (const status of STORY_STATUSES.filter((s) => s !== 'moved')) {
      expect(statusSettableFrom(status)).toBe(true)
    }
    expect(statusSettableFrom('wat')).toBe(true)
  })

  it('recognises every stored status and nothing else', () => {
    for (const status of STORY_STATUSES) expect(isStoryStatus(status)).toBe(true)
    expect(isStoryStatus('+')).toBe(false)
    expect(isStoryStatus('')).toBe(false)
  })

  it('falls back to the raw value for a label it does not know', () => {
    expect(statusLabel('wat')).toBe('wat')
  })
})
