import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STORY_READINESS_COPY } from '../utils/storyReadinessViewConstants'
import { useStoryReadinessFix } from './useStoryReadinessFix'

const mocks = vi.hoisted(() => ({ start: vi.fn() }))
vi.mock('../api/generated', () => ({ startStoryReadinessChat: mocks.start }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function fix() {
  const onOpen = vi.fn()
  const onError = vi.fn()
  const { result } = renderHook(() => useStoryReadinessFix('p1', 's1', { onOpen, onError }))
  return { run: result.current, onOpen, onError }
}

describe('useStoryReadinessFix', () => {
  it('shows the chat opening before the start answers, then starts it for the story', async () => {
    let answer: (value: unknown) => void = () => undefined
    mocks.start.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)))
    const { run, onOpen, onError } = fix()
    run()
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(mocks.start).toHaveBeenCalledWith({
      path: { projectId: 'p1', storyId: 's1' },
      throwOnError: true,
    })
    await act(async () => answer({ data: { chatContextId: '/projects/p1/stories/s1' } }))
    expect(onError).not.toHaveBeenCalled()
  })

  it('tells why when the start is refused', async () => {
    mocks.start.mockRejectedValueOnce({ error: 'Nothing is missing on this story.' })
    const { run, onError } = fix()
    await act(async () => run())
    expect(onError).toHaveBeenCalledWith(expect.any(String))
  })

  it('falls back to its own words when the refusal says nothing', async () => {
    mocks.start.mockRejectedValueOnce(undefined)
    const { run, onError } = fix()
    await act(async () => run())
    expect(onError).toHaveBeenCalledWith(STORY_READINESS_COPY.fixFailed)
  })
})
