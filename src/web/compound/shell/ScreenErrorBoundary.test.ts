import { afterEach, describe, expect, it, vi } from 'vitest'
import ScreenErrorBoundary from './ScreenErrorBoundary'
import { recordingTaps } from '../../../headless/api/RecordingTaps'
import type { RecordingTap } from '../../../headless/utils/recorderTypes'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ScreenErrorBoundary', () => {
  it('reports a caught render error to a listening recorder, naming the screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const seen: RecordingTap[] = []
    const stop = recordingTaps.listen((tap) => seen.push(tap))
    const error = new Error('cannot read x')
    try {
      new ScreenErrorBoundary({ screen: 'Stories', children: null }).componentDidCatch(error, {
        componentStack: '\n    at StoryList',
      })
    } finally {
      stop()
    }
    expect(seen).toEqual([
      {
        kind: 'render',
        at: expect.any(Number),
        message: '[Stories] cannot read x',
        stack: `${error.stack}\n    at StoryList`,
      },
    ])
  })
})
