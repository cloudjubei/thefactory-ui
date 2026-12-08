import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ParkNoteComposer from './ParkNoteComposer'

vi.mock('../files/ReferenceTextarea', () => ({
  default: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (text: string) => void
    ariaLabel?: string
  }) => (
    <textarea aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))

const COPY = { prompt: 'What should change?', submitLabel: 'Send' }

afterEach(cleanup)

describe('ParkNoteComposer — the draft', () => {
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
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(onSend).toHaveBeenCalledWith('Drop it', undefined, undefined)
  })
})
