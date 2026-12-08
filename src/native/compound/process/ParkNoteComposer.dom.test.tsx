import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Button', async () => ({
  Button: (await import('../stories/storyPlan/nativeStoryPlanMocks')).nativePrimitivesMock.Button,
}))
vi.mock('../files/ReferenceTextarea', () => ({
  default: ({
    value,
    onChangeText,
    placeholder,
  }: {
    value: string
    onChangeText: (text: string) => void
    placeholder?: string
  }) => (
    <textarea
      aria-label={placeholder}
      value={value}
      onChange={(e) => onChangeText(e.target.value)}
    />
  ),
}))
vi.mock('./AnswerFiles', () => ({ default: () => null }))

import ParkNoteComposer from './ParkNoteComposer'

const COPY = { prompt: 'What should change?', submitLabel: 'Send' }

afterEach(cleanup)

describe('native ParkNoteComposer — the draft', () => {
  it('starts from the given draft and hands every edit to its owner', () => {
    const onDraftChange = vi.fn()
    render(
      <ParkNoteComposer
        copy={COPY}
        initialDraft="Keep the rework"
        onDraftChange={onDraftChange}
        onSend={vi.fn()}
        onCancel={vi.fn()}
      />,
    )
    const field = screen.getByLabelText(COPY.prompt) as HTMLTextAreaElement
    expect(field.value).toBe('Keep the rework')
    fireEvent.change(field, { target: { value: 'Keep the rework, drop the rest' } })
    expect(onDraftChange).toHaveBeenCalledWith('Keep the rework, drop the rest')
    expect(field.value).toBe('Keep the rework, drop the rest')
  })

  it('sends what was typed', () => {
    const onSend = vi.fn()
    render(<ParkNoteComposer copy={COPY} required onSend={onSend} onCancel={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(COPY.prompt), { target: { value: 'Drop it' } })
    fireEvent.click(screen.getByText('Send'))
    expect(onSend).toHaveBeenCalledWith('Drop it', undefined, undefined)
  })
})
