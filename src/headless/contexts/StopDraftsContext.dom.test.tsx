import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { StopPlace } from '../utils/stopDraftTypes'
import { StopDrafts, useStopDraft, useUnsentStopDraft, useUnsentWords } from './StopDraftsContext'

afterEach(cleanup)

function Field({ words }: { words: string }) {
  useStopDraft({ open: true, words })
  return null
}

function Unsent() {
  const { unsent } = useUnsentStopDraft()
  return <output>{unsent ? [unsent.words, unsent.from].filter(Boolean).join(' / ') : ''}</output>
}

function NewNote() {
  return <p data-testid="note">{useUnsentWords()}</p>
}

const page = (
  stop: string | undefined,
  { owner, place, words, note }: { owner?: string; place?: StopPlace; words?: string; note?: true },
) => (
  <StopDrafts stop={stop} place={place} {...(owner ? { owner } : {})}>
    {words ? <Field words={words} /> : null}
    <Unsent />
    {note ? <NewNote /> : null}
  </StopDrafts>
)

const shown = () => screen.getByRole('status').textContent

describe('StopDrafts', () => {
  it('keeps a page’s words while another page is open, and never shows them there', () => {
    const { rerender } = render(page('a', { owner: 'top', words: 'Both sides.' }))
    rerender(page('b', { owner: 'top' }))
    expect(shown()).toBe('Both sides.')
    rerender(page('n', { owner: 'nested' }))
    expect(shown()).toBe('')
    rerender(page('b', { owner: 'top' }))
    expect(shown()).toBe('Both sides.')
  })

  it('names the feature words were written for, and starts no other feature’s note with them', () => {
    const menu = { id: 'r1', label: 'The menu' }
    const guide = { id: 'r2', label: 'The guide' }
    const { rerender } = render(page('a', { place: menu, words: 'Both sides.' }))
    rerender(page('b', { place: guide }))
    expect(shown()).toBe('Both sides. / The menu')
    rerender(page('b', { place: guide, note: true }))
    expect(screen.getByTestId('note').textContent).toBe('')
    expect(shown()).toBe('Both sides. / The menu')
  })
})
