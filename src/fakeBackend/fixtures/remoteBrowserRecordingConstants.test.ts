import { describe, expect, it } from 'vitest'
import { UI_BROWSER_RECORDING_DEFAULTS } from 'thefactory-tools/constants'

import { FAKE_BROWSER_RECORDING_MAX_SEC } from './remoteBrowserRecordingConstants'

describe('the fake browser recording cap', () => {
  it('stops a recording when the recorder itself does', () => {
    expect(FAKE_BROWSER_RECORDING_MAX_SEC).toBe(UI_BROWSER_RECORDING_DEFAULTS.maxMs / 1000)
  })
})
