import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { storyPlanReviewOf } from '../utils/storyPlanReview.fixture'
import type { StoryPlanReviewFlash } from '../utils/storyPlanReviewTypes'
import { useStoryPlanListReveal } from './useStoryPlanListReveal'

afterEach(cleanup)

const view = storyPlanReviewOf().view

const reveal = (flash: StoryPlanReviewFlash | undefined) =>
  renderHook(
    (props: { flash: StoryPlanReviewFlash | undefined }) =>
      useStoryPlanListReveal({ view, flash: props.flash }),
    { initialProps: { flash } },
  )

describe('useStoryPlanListReveal', () => {
  it('reveals nothing until a jump', () => {
    expect(reveal(undefined).result.current.reveal).toBeUndefined()
  })

  it('reveals the story feature row a jump lands on, again on each jump', () => {
    const { result, rerender } = reveal({ target: 'feature:tests', key: 1 })
    expect(result.current.reveal).toEqual({ key: 1, row: 'tests' })
    rerender({ flash: { target: 'feature:tests', key: 2 } })
    expect(result.current.reveal).toEqual({ key: 2, row: 'tests' })
  })

  it('reveals the row holding a question a jump lands on', () => {
    const { result } = reveal({ target: 'question:q-retry', key: 3 })
    expect(result.current.reveal).toBeUndefined()
    act(() => result.current.newFeatureAt('retry', 72))
    expect(result.current.reveal).toEqual({ key: 3, footerY: 72 })
  })

  it('reveals a new feature already laid out the moment a jump lands on it', () => {
    const { result, rerender } = reveal(undefined)
    act(() => result.current.newFeatureAt('retry', 40))
    expect(result.current.reveal).toBeUndefined()
    rerender({ flash: { target: 'feature:retry', key: 4 } })
    expect(result.current.reveal).toEqual({ key: 4, footerY: 40 })
  })

  it('follows a new feature the jump lands on when it lays out again', () => {
    const { result } = reveal({ target: 'feature:retry', key: 5 })
    act(() => result.current.newFeatureAt('retry', 40))
    act(() => result.current.newFeatureAt('retry', 64))
    expect(result.current.reveal).toEqual({ key: 5, footerY: 64 })
  })

  it('does not move for another new feature laying out, nor for the Overview', () => {
    const { result, rerender } = reveal({ target: 'overview', key: 6 })
    act(() => result.current.newFeatureAt('retry', 40))
    expect(result.current.reveal).toBeUndefined()
    rerender({ flash: { target: 'feature:tests', key: 7 } })
    act(() => result.current.newFeatureAt('retry', 90))
    expect(result.current.reveal).toEqual({ key: 7, row: 'tests' })
  })
})
