import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STORIES_LOAD_ERROR_COPY } from '../../../headless/utils/storiesLoadConstants'
import StoriesLoadError from './StoriesLoadError'

afterEach(cleanup)

describe('StoriesLoadError', () => {
  it('says the stories could not load, why, and reads again on Try again', () => {
    const onRetry = vi.fn()
    render(<StoriesLoadError error={new Error('backend down')} onRetry={onRetry} />)
    expect(screen.getByRole('alert').textContent).toContain(STORIES_LOAD_ERROR_COPY.title)
    expect(screen.getByText('backend down')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: STORIES_LOAD_ERROR_COPY.retry }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
