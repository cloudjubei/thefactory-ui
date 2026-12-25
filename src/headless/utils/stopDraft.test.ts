import { describe, expect, it } from 'vitest'

import { unsentStopLine } from './stopDraft'

describe('unsentStopLine', () => {
  it('says why, whose words they are when another feature shows, and that nothing went where there are none', () => {
    const words = 'Both sides.'
    expect(unsentStopLine({ why: 'changed', words })).toBe(
      'The stop changed, so your words were not sent:',
    )
    expect(unsentStopLine({ why: 'changed', words, from: 'The menu' })).toBe(
      'The stop changed, so your words for “The menu” were not sent:',
    )
    expect(unsentStopLine({ why: 'refused', words })).toBe('Your words were not sent:')
    expect(unsentStopLine({ why: 'refused', words, from: 'The menu' })).toBe(
      'Your words for “The menu” were not sent:',
    )
    expect(unsentStopLine({ why: 'changed', words: '' })).toBe(
      'The stop changed, so nothing was sent.',
    )
  })
})
