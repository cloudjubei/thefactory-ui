import { DEFAULT_PROCESS_MANAGER_SETTINGS } from 'thefactory-tools/constants'
import { describe, expect, it } from 'vitest'

import { FAKE_MANAGER_DEFAULTS } from './managerDefaults'

describe('FAKE_MANAGER_DEFAULTS', () => {
  it('are the built-in manager settings the real backend puts in effect', () => {
    expect(FAKE_MANAGER_DEFAULTS).toEqual(DEFAULT_PROCESS_MANAGER_SETTINGS)
  })
})
