import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import NoteCommentInput from './NoteCommentInput'

type InputProps = {
  accessibilityLabel?: string
  style?: { height?: number; minHeight?: number }
  onContentSizeChange?: (event: { nativeEvent: { contentSize: { height: number } } }) => void
}

const shown = vi.hoisted(() => ({ props: undefined as InputProps | undefined }))

vi.mock('react-native', () => ({
  TextInput: (props: InputProps) => {
    shown.props = props
    return <textarea aria-label={props.accessibilityLabel} />
  },
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

afterEach(cleanup)

describe('NoteCommentInput', () => {
  it('grows to show every line of its note, never under its least height', () => {
    render(<NoteCommentInput label="Note 1" value="" minHeight={36} onChangeText={() => {}} />)
    expect(shown.props?.style?.height).toBe(36)
    act(() => shown.props?.onContentSizeChange?.({ nativeEvent: { contentSize: { height: 60 } } }))
    expect(shown.props?.style?.height).toBe(60)
    act(() =>
      shown.props?.onContentSizeChange?.({ nativeEvent: { contentSize: { height: 60.4 } } }),
    )
    expect(shown.props?.style?.height).toBe(60)
    act(() => shown.props?.onContentSizeChange?.({ nativeEvent: { contentSize: { height: 10 } } }))
    expect(shown.props?.style?.height).toBe(36)
  })
})
