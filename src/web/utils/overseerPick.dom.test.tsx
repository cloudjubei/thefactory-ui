import { useState } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { overseerPickMarkup } from './overseerPick'

afterEach(cleanup)

function KeyCard() {
  const [key, setKey] = useState('')
  const [notes, setNotes] = useState('')
  return (
    <section data-testid="card">
      <input
        type="password"
        aria-label="API key"
        value={key}
        onChange={(e) => setKey(e.target.value)}
      />
      <textarea aria-label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <input type="hidden" name="csrf" defaultValue="csrf-abc" />
      <input type="submit" value="Save key" />
      <a href="https://h/x?token=sk-in-url">Docs</a>
    </section>
  )
}

describe('overseerPickMarkup', () => {
  it('keeps no typed value of a picked card, nor a token in its markup', () => {
    const view = render(<KeyCard />)
    fireEvent.change(view.getByLabelText('API key'), { target: { value: 'sk-ant-secret123' } })
    fireEvent.change(view.getByLabelText('Notes'), { target: { value: 'my password is hunter2' } })
    const card = view.getByTestId('card')
    expect(card.outerHTML).toContain('sk-ant-secret123')
    const markup = overseerPickMarkup(card)
    expect(markup).not.toContain('sk-ant-secret123')
    expect(markup).not.toContain('hunter2')
    expect(markup).not.toContain('csrf-abc')
    expect(markup).not.toContain('sk-in-url')
    expect(markup).toContain('value="Save key"')
    expect(markup).toContain('type="password"')
    expect(card.outerHTML).toContain('sk-ant-secret123')
  })

  it('masks a picked input itself, and keeps the markup to the most it may hold', () => {
    const view = render(<input aria-label="Key" defaultValue="sk-ant-secret123" />)
    const input = view.getByLabelText('Key')
    expect(overseerPickMarkup(input)).toBe('<input aria-label="Key">')
    expect(overseerPickMarkup(view.container, 5)).toBe('<div>')
  })
})
