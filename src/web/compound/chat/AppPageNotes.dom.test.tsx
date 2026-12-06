import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppPageMark } from '../../../headless/utils/appNotesTypes'
import AppPageNotes from './AppPageNotes'

afterEach(cleanup)

const MARKS: AppPageMark[] = [
  {
    id: 'a',
    badge: '1',
    agent: false,
    kind: 'element',
    box: { x: 10, y: 20, width: 30, height: 40 },
  },
  { id: 'b', badge: 'A1', agent: true, kind: 'area', box: { x: 0, y: 0, width: 5, height: 5 } },
]

describe('AppPageNotes', () => {
  it('draws a badge and outline per note, the agent’s marked as its own', () => {
    const view = render(<AppPageNotes marks={MARKS} numbers />)
    expect(view.getByText('1')).toBeTruthy()
    expect(view.getByLabelText('Agent note 1').textContent).toBe('A1')
    expect(view.container.querySelectorAll('[data-note-mark]')).toHaveLength(2)
  })

  it('links a badge under the pointer with its row', () => {
    const link = vi.fn()
    const view = render(<AppPageNotes marks={MARKS} numbers onLinkNote={link} linkedNoteId="a" />)
    fireEvent.mouseEnter(view.getByText('1'))
    expect(link).toHaveBeenLastCalledWith('a')
    fireEvent.mouseLeave(view.getByText('1'))
    expect(link).toHaveBeenLastCalledWith(null)
    expect(view.container.querySelector('[data-note-mark="a"]')!.getAttribute('data-linked')).toBe(
      'true',
    )
  })

  it('with numbers off, shows only the note linked or flashing', () => {
    const view = render(
      <AppPageNotes marks={MARKS} numbers={false} linkedNoteId={null} flashNoteId="b" />,
    )
    expect(view.container.querySelectorAll('[data-note-mark]')).toHaveLength(1)
    expect(view.container.querySelector('[data-note-mark="b"]')).not.toBeNull()
  })
})
