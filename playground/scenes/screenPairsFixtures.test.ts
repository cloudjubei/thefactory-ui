import { describe, expect, it } from 'vitest'
import {
  buildAwareScreenPairs,
  measuredScreenPairs,
  SCREEN_PAIR_TILES,
} from './screenPairsFixtures'

describe('measured Screens showcase', () => {
  it('keeps chronological inputs and derives measured classes, order and original numbers', () => {
    expect(SCREEN_PAIR_TILES.map((tile) => tile.ref.id)).toEqual([
      'Account-before',
      'Account-after',
      'Account-motion',
      'Checkout-before',
      'Checkout-after',
      'Gallery-before',
      'Gallery-after',
      'Legacy-before',
      'Legacy-after',
    ])
    const pairs = measuredScreenPairs()
    expect(pairs.map(({ key, index, class: kind }) => [key, index, kind])).toEqual([
      ['Checkout', 2, 'changed'],
      ['Account', 1, 'unchanged'],
      ['Gallery', 3, 'unavailable'],
      ['Legacy', 4, 'pair'],
    ])
    const clip = SCREEN_PAIR_TILES.find((tile) => tile.ref.id === 'Account-motion')
    expect(clip?.ref.kind).toBe('recording')
    expect(clip?.ref.mediaType).toBe('video/mp4')
    expect(clip?.ref.phase).toBeUndefined()
    expect(clip?.ref.subject).toBe('Account')
    expect(pairs.find((pair) => pair.key === 'Account')?.recording?.ref.id).toBe('Account-motion')
    for (const key of ['Checkout', 'Gallery', 'Legacy']) {
      expect(pairs.find((pair) => pair.key === key)?.recording).toBeUndefined()
    }
  })

  it('keeps that clip on the current Account build and off the earlier head', () => {
    const pairs = buildAwareScreenPairs()
    expect(pairs.find((pair) => pair.title === 'Account' && !pair.earlier)?.recording?.ref.id).toBe(
      'Account-motion',
    )
    expect(
      pairs.find((pair) => pair.title === 'Account' && pair.earlier)?.recording,
    ).toBeUndefined()
    for (const title of ['Checkout', 'Gallery', 'Legacy']) {
      expect(pairs.find((pair) => pair.title === title)?.recording).toBeUndefined()
    }
  })

  it('supplies fixed, loaded two-sided images and selects each overlay by key, not position', () => {
    const pairs = measuredScreenPairs()
    for (const subject of ['Account', 'Checkout', 'Gallery', 'Legacy']) {
      const pair = pairs.find((candidate) => candidate.key === subject)!
      expect(pair.before?.ref.id).toBe(`${subject}-before`)
      expect(pair.after?.ref.id).toBe(`${subject}-after`)
      expect(pair.before?.dataUri).toMatch(/^data:image\/svg\+xml,/)
      expect(pair.after?.dataUri).toMatch(/^data:image\/svg\+xml,/)
      if (subject === 'Checkout') expect(pair.before?.dataUri).not.toBe(pair.after?.dataUri)
      else expect(pair.before?.dataUri).toBe(pair.after?.dataUri)
    }
    expect(measuredScreenPairs()).toEqual(pairs)
  })
})
