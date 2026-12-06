import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import SentAppNotes from './SentAppNotes'

afterEach(cleanup)

const NOTES: AppNote[] = [
  {
    id: 'a',
    projectId: 'p',
    comment: 'Make it bigger',
    targets: [{ kind: 'element', selector: '#u', outerHtml: '<button>Upgrade</button>' }],
    screenshotFile: '.factory/attachments/u.png',
  },
  {
    id: 'b',
    projectId: 'p',
    comment: '',
    targets: [{ kind: 'element', selector: 'h1', outerHtml: '<h1>Billing</h1>' }],
  },
]

describe('SentAppNotes', () => {
  it('lists a message’s notes: number, picture, label and note', async () => {
    const getPictureUrl = vi.fn(async () => 'blob:u')
    const view = render(<SentAppNotes notes={NOTES} getPictureUrl={getPictureUrl} />)
    await act(async () => {})
    const items = view.getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      '1“Upgrade” button — Make it bigger',
      '2BillingHeading “Billing”',
    ])
    expect(view.container.querySelector('img')?.getAttribute('src')).toBe('blob:u')
  })

  it('marks the notes an agent made as the agent’s', () => {
    const view = render(
      <SentAppNotes notes={NOTES.map((note) => ({ ...note, author: 'agent' as const }))} />,
    )
    expect(view.getByLabelText('Agent note 1')).toBeTruthy()
    expect(view.getByLabelText('Agent note 2')).toBeTruthy()
  })
})
