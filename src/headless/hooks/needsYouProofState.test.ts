import { describe, expect, it } from 'vitest'

import { NO_NEEDS_YOU_PROOF, settleNeedsYouProof, startNeedsYouProof } from './needsYouProofState'

describe('startNeedsYouProof', () => {
  it('closes the form and shows the card covered, clearing its last error', () => {
    const before = {
      formFor: 'ny-1',
      proving: { 'ny-2': 'x' },
      errors: { 'ny-1': 'No.', 'ny-3': 'No.' },
    }
    expect(startNeedsYouProof(before, 'ny-1', 'Passing run')).toEqual({
      formFor: undefined,
      proving: { 'ny-2': 'x', 'ny-1': 'Passing run' },
      errors: { 'ny-3': 'No.' },
    })
  })
})

describe('settleNeedsYouProof', () => {
  const proving = startNeedsYouProof(NO_NEEDS_YOU_PROOF, 'ny-1', 'Passing run')

  it('stops showing it covered once the run carries the decision', () => {
    expect(settleNeedsYouProof(proving, 'ny-1', undefined)).toEqual(NO_NEEDS_YOU_PROOF)
  })

  it('puts the card back with why it did not go through', () => {
    expect(settleNeedsYouProof(proving, 'ny-1', 'a.png was not filed.')).toEqual({
      formFor: undefined,
      proving: {},
      errors: { 'ny-1': 'a.png was not filed.' },
    })
  })
})
