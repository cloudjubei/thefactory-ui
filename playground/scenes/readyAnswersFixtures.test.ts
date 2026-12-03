import { describe, expect, it } from 'vitest'
import { verifyProofView } from '../../src/headless/utils/verifyProof'
import { PARTIAL_PROOF, PARTIAL_PROOF_TILES } from './readyAnswersFixtures'

describe('partial proof motion clip', () => {
  it('badges Bio grows and leaves Character count and the walkthrough alone', () => {
    expect(PARTIAL_PROOF.recordingIds).toEqual([])
    expect(PARTIAL_PROOF_TILES.map((tile) => tile.ref.id)).toEqual([
      'b-grow',
      'a-grow',
      'bio-motion',
      'b-count',
      'a-count',
    ])
    const clip = PARTIAL_PROOF_TILES.find((tile) => tile.ref.id === 'bio-motion')
    expect(clip?.ref.kind).toBe('recording')
    expect(clip?.ref.mediaType).toBe('video/mp4')
    expect(clip?.ref.phase).toBeUndefined()
    const view = verifyProofView(PARTIAL_PROOF, PARTIAL_PROOF_TILES, { standing: 'unchecked' })
    expect(
      view.screens.find((screen) => screen.title === 'Bio grows on first edit')?.recording?.ref.id,
    ).toBe('bio-motion')
    expect(
      view.screens.find((screen) => screen.title === 'Character count')?.recording,
    ).toBeUndefined()
    expect(view.recordings).toEqual([])
  })
})
