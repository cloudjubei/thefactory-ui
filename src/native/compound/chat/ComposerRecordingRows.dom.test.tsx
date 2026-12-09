import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import ComposerRecordingRows from './ComposerRecordingRows'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconCheck: () => null,
  IconChevronDown: () => null,
  IconClose: () => null,
  IconVideo: () => null,
}))
vi.mock('./ComposerVideoMarks', () => ({ default: () => null }))

afterEach(cleanup)

const REF: ChatRecordingRef = {
  clip: null,
  bundle: '.factory/attachments/c/recording-1.recording',
  streams: ['console', 'network'],
  ticked: [],
  source: { kind: 'overseer', path: '/', title: 'Home', projectId: 'ui' },
}

describe('native ComposerRecordingRows', () => {
  it('shows what was recorded and what goes in the message, folded', () => {
    const view = render(<ComposerRecordingRows recordings={[REF]} />)
    expect(view.getByText('Recording · Overseer · Home')).toBeTruthy()
    expect(view.getByText('Console and network kept in the recording')).toBeTruthy()
    expect(view.queryByLabelText('Console in the message')).toBeNull()
    expect(view.queryByLabelText('Remove the recording')).toBeNull()
  })

  it('ticks a stream into the message from the fold', () => {
    const onChangeRecordings = vi.fn()
    const view = render(
      <ComposerRecordingRows recordings={[REF]} onChangeRecordings={onChangeRecordings} />,
    )
    fireEvent.click(view.getByLabelText('Show what goes in the message'))
    fireEvent.click(view.getByLabelText('Network in the message'))
    expect(onChangeRecordings).toHaveBeenCalledWith([{ ...REF, ticked: ['network'] }])
  })

  it('keeps a clip’s video ticked and fixed in the fold', () => {
    const clipped: ChatRecordingRef = {
      ...REF,
      clip: '.factory/attachments/c/clip.webm',
      streams: ['video', 'console'],
      ticked: [],
    }
    const view = render(
      <ComposerRecordingRows recordings={[clipped]} onChangeRecordings={vi.fn()} initialExpanded />,
    )
    expect(view.getByText('Video in the message · console kept in the recording')).toBeTruthy()
    expect((view.getByLabelText('Video in the message') as HTMLButtonElement).disabled).toBe(true)
    expect((view.getByLabelText('Console in the message') as HTMLButtonElement).disabled).toBe(
      false,
    )
  })

  it('takes the recording off', () => {
    const onChangeRecordings = vi.fn()
    const view = render(
      <ComposerRecordingRows recordings={[REF]} onChangeRecordings={onChangeRecordings} />,
    )
    fireEvent.click(view.getByLabelText('Remove the recording'))
    expect(onChangeRecordings).toHaveBeenCalledWith([])
  })
})
