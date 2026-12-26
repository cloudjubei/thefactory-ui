import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SignInSessionView } from '../../../headless'
import SignInSessionPanel from './SignInSessionPanel'

vi.mock('react-native', async () => ({
  ...(await import('../chat/appNoteTestMocks')).appNoteReactNativeMock,
  ScrollView: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  ActivityIndicator: () => <span role="progressbar" />,
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/Button', () => ({ Button: () => null }))
vi.mock('../../primitives/Input', () => ({ Input: () => <input /> }))
vi.mock('../../primitives/Alert', () => ({
  default: ({ children }: { children: string }) => <div role="alert">{children}</div>,
}))
vi.mock('../../icons/IconExternalLink', () => ({ IconExternalLink: () => null }))

const PLANS: SignInSessionView = {
  id: 's',
  title: 'Sign in to Builder',
  hint: '',
  surface: 'prompt',
  input: {
    label: 'Which plan?',
    choices: [
      { label: 'Starter', answer: '1' },
      { label: 'Pro', answer: '2' },
    ],
  },
}

afterEach(cleanup)

describe('SignInSessionPanel on a phone', () => {
  it('sends a choice in one tap, and turns only that row while it is on its way', () => {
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
    const { rerender } = render(panel({ ...PLANS, problem: 'Not taken.' }))
    expect(screen.getByRole('alert').textContent).toBe('Not taken.')
    expect(screen.queryByRole('textbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pro Send' }))
    expect(onAnswer.mock.calls).toEqual([['2']])

    rerender(panel({ ...PLANS, answering: true }))
    const rows = screen.getAllByRole<HTMLButtonElement>('button')
    expect(rows.map((row) => row.disabled)).toEqual([true, true])
    expect(rows.map((row) => !!row.querySelector('[role=progressbar]'))).toEqual([false, true])
  })
})
