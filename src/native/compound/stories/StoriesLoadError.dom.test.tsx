import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import { STORIES_LOAD_ERROR_COPY } from '../../../headless/utils/storiesLoadConstants'
import StoriesLoadError from './StoriesLoadError'

afterEach(cleanup)

describe('StoriesLoadError (native)', () => {
  it('says the stories could not load, why, and reads again on Try again', () => {
    const onRetry = vi.fn()
    render(<StoriesLoadError error={new Error('backend down')} onRetry={onRetry} />)
    expect(screen.getByText(STORIES_LOAD_ERROR_COPY.title)).toBeTruthy()
    expect(screen.getByText('backend down')).toBeTruthy()
    fireEvent.click(screen.getByText(STORIES_LOAD_ERROR_COPY.retry))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
