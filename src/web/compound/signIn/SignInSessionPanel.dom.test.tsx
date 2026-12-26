import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SignInSessionView } from '../../../headless'
import SignInSessionPanel from './SignInSessionPanel'

const BASE = { id: 's', title: 'Sign in to Builder', hint: '', surface: 'prompt' as const }
const CODE: SignInSessionView = {
  ...BASE,
  url: 'https://auth.builder.example/a',
  input: { label: 'Paste the code' },
}
const FINISHING: SignInSessionView = { ...BASE, message: 'Finishing…' }
const PLAN: SignInSessionView = {
  ...BASE,
  message: 'Which plan?\n1. Starter',
  input: { label: 'Type the number of your choice' },
}

function shown(first: SignInSessionView) {
  const onAnswer = vi.fn()
  const panel = (view: SignInSessionView) => (
    <SignInSessionPanel
      view={view}
      onClose={() => {}}
      onAnswer={onAnswer}
      onOpenPage={() => {}}
      onAlternative={() => {}}
    />
  )
  const { rerender } = render(panel(first))
  const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name })
  return {
    onAnswer,
    button,
    show: (view: SignInSessionView) => rerender(panel(view)),
    send: (label: string, text: string) => {
      fireEvent.change(screen.getByLabelText(label), { target: { value: text } })
      button('Send').focus()
      fireEvent.click(button('Send'))
      button('Send').blur()
    },
  }
}

afterEach(cleanup)

describe('SignInSessionPanel', () => {
  it.each([
    ['at once', []],
    ['after it said it was finishing', [FINISHING]],
  ])('has the next question’s field ready to type in, %s', (_when, between) => {
    const panel = shown(CODE)
    panel.send('Paste the code', '4/abc')
    panel.show({ ...CODE, answering: true })
    for (const view of between) panel.show(view)
    panel.show(PLAN)
    expect(document.activeElement).toBe(screen.getByLabelText('Type the number of your choice'))
    panel.send('Type the number of your choice', '1')
    expect(panel.onAnswer.mock.calls).toEqual([['4/abc'], ['1']])
  })

  it('has the field ready again when the answer was not taken', () => {
    const panel = shown(PLAN)
    panel.send('Type the number of your choice', '7')
    panel.show({ ...PLAN, answering: true })
    panel.show({ ...PLAN, answering: false, error: 'Not taken.' })
    expect(document.activeElement).toBe(screen.getByLabelText('Type the number of your choice'))
  })

  it('leaves the focus where the person put it', () => {
    const panel = shown(CODE)
    panel.send('Paste the code', '4/abc')
    panel.button('Close').focus()
    panel.show(PLAN)
    expect(document.activeElement).toBe(panel.button('Close'))
  })

  it('takes no focus before anything was answered', () => {
    const panel = shown(FINISHING)
    panel.show(CODE)
    expect(document.activeElement).toBe(document.body)
  })
})
