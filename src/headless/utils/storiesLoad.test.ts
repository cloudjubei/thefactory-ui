import { describe, expect, it } from 'vitest'

import { storiesLoadFailure } from './storiesLoad'

describe('storiesLoadFailure', () => {
  const error = new Error('backend down')

  it('is the error when a loaded list holds no stories', () => {
    expect(storiesLoadFailure({ isLoaded: true, loadError: error, storyCount: 0 })).toBe(error)
  })

  it('is nothing while the list is still loading', () => {
    expect(storiesLoadFailure({ isLoaded: false, loadError: error, storyCount: 0 })).toBeNull()
  })

  it('is nothing when stories are held, so a failed refresh keeps them in view', () => {
    expect(storiesLoadFailure({ isLoaded: true, loadError: error, storyCount: 3 })).toBeNull()
  })

  it('is nothing without an error, so an empty project reads as empty', () => {
    expect(storiesLoadFailure({ isLoaded: true, loadError: null, storyCount: 0 })).toBeNull()
  })
})
