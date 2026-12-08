import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GROUP_REVIEW_HANDOFF_TEXT as copy,
  type GroupReviewHandoffView,
} from '../../../../headless'
import NativeHandoff from '../../../../native/compound/process/signoff/GroupReviewHandoff'
import WebHandoff from './GroupReviewHandoff'

vi.mock('react-native', () => ({
  View: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  Linking: { openURL: vi.fn() },
}))
vi.mock('../../../../native/hooks/useNativeTheme', async () => {
  const { nativeLightTheme } = await import('../../../../tokens/native')
  return { useNativeTheme: () => ({ theme: nativeLightTheme }) }
})
vi.mock('../../../../native/primitives/Alert', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
vi.mock('../../../../native/primitives/Button', () => ({
  Button: ({
    children,
    disabled,
    onPress,
  }: {
    children: ReactNode
    disabled?: boolean
    onPress?: () => void
  }) => (
    <button disabled={disabled} onClick={onPress}>
      {children}
    </button>
  ),
}))
vi.mock('../../../../native/primitives/Modal', () => ({
  ConfirmDialog: ({
    isOpen,
    title,
    confirmLabel,
    onConfirm,
  }: {
    isOpen: boolean
    title: string
    confirmLabel: string
    onConfirm: () => void
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <button onClick={onConfirm}>{confirmLabel}</button>
      </div>
    ) : null,
}))

afterEach(cleanup)

const manual: GroupReviewHandoffView = {
  action: 'confirm-manual',
  delivery: 'manual-only',
  text: 'Please review the PRs',
  destination: { label: '#engineering', url: 'https://app.slack.com/archives/C1' },
  problems: [],
}

describe.each([
  { platform: 'web', Handoff: WebHandoff },
  { platform: 'native', Handoff: NativeHandoff },
])('$platform Slack handoff', ({ Handoff }) => {
  it('shows request feedback and blocks retry for an ordinary uncertain outcome', () => {
    const onDeliver = vi.fn(async () => false)
    const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
    const ready: GroupReviewHandoffView = { ...manual, action: 'send', delivery: 'ready' }
    const { rerender } = render(<Handoff {...props} view={{ ...ready, pending: 'send' }} />)
    const sending = screen.getByRole('button', { name: copy.sending })
    expect(sending.hasAttribute('disabled')).toBe(true)
    expect(screen.getAllByText(copy.sending)).toHaveLength(2)
    fireEvent.click(sending)
    expect(onDeliver).not.toHaveBeenCalled()

    rerender(<Handoff {...props} view={{ ...ready, delivery: 'failed' }} />)
    fireEvent.click(screen.getByRole('button', { name: copy.retry }))
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('send')

    rerender(<Handoff {...props} view={{ ...ready, action: undefined, delivery: 'uncertain' }} />)
    expect(screen.getByText(copy.uncertain)).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it.each(['posted', 'manual-confirmed'] as const)(
    'resumes review tracking from %s without asking to send or confirm again',
    (delivery) => {
      const onDeliver = vi.fn(async () => true)
      const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
      const recorded: GroupReviewHandoffView = { ...manual, delivery, action: 'resume-tracking' }
      const { rerender } = render(<Handoff {...props} view={recorded} />)
      expect(screen.getByText(copy.resumeDetail)).toBeTruthy()
      expect(screen.queryByRole('button', { name: copy.send })).toBeNull()
      expect(screen.queryByRole('button', { name: copy.confirm })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: copy.resume }))
      expect(onDeliver).toHaveBeenCalledExactlyOnceWith('resume-tracking')

      rerender(
        <Handoff
          {...props}
          view={{ ...recorded, action: undefined, pending: 'resume-tracking' }}
        />,
      )
      const resuming = screen.getByRole('button', { name: copy.resuming })
      expect(resuming.hasAttribute('disabled')).toBe(true)
      fireEvent.click(resuming)
      expect(onDeliver).toHaveBeenCalledTimes(1)
      rerender(<Handoff {...props} view={{ ...recorded, action: undefined, tracking: true }} />)
      expect(screen.queryByRole('button')).toBeNull()
    },
  )

  it('offers Copy and a separate confirmation when the server switches to manual-only', () => {
    const onDeliver = vi.fn(async () => true)
    const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
    const { rerender } = render(
      <Handoff
        {...props}
        view={{ ...manual, delivery: 'ready', action: 'send', pending: 'send' }}
      />,
    )
    rerender(<Handoff {...props} view={{ ...manual, detail: 'Reconnect Slack to send.' }} />)
    expect(screen.getByRole('button', { name: copy.copy })).toBeTruthy()
    expect(screen.queryByRole('button', { name: copy.send })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: copy.confirm }))
    expect(screen.getByRole('dialog', { name: copy.confirmTitle })).toBeTruthy()
    expect(onDeliver).not.toHaveBeenCalled()
  })

  it('shows the refusal and duplicate risk without claiming delivery failed', () => {
    const onDeliver = vi.fn(async () => false)
    const detail = 'Slack did not post the update (Slack chat.postMessage: not_in_channel).'
    render(
      <Handoff
        busy={false}
        acting={undefined}
        onDeliver={onDeliver}
        onCopy={undefined}
        view={{ ...manual, delivery: 'uncertain', detail, retryWithRisk: true, action: 'send' }}
      />,
    )
    expect(screen.getByText(detail)).toBeTruthy()
    expect(screen.getByText(copy.retryRisk)).toBeTruthy()
    expect(screen.queryByText(copy.notPosted)).toBeNull()
    expect(screen.queryByText(copy.uncertain)).toBeNull()
    expect(onDeliver).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: copy.retry }))
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('send')
  })

  it.each([
    {
      change: 'destination URL',
      next: {
        ...manual,
        destination: { label: '#engineering', url: 'https://app.slack.com/archives/C1/p123' },
      },
    },
    { change: 'message text', next: { ...manual, text: 'Please review the updated PRs' } },
    { change: 'manual eligibility', next: { ...manual, action: undefined } },
  ])('discards confirmation after a change to $change', async ({ next }) => {
    const onDeliver = vi.fn(async () => true)
    const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
    const dialog = () => screen.queryByRole('dialog', { name: copy.confirmTitle })
    const open = () => fireEvent.click(screen.getByRole('button', { name: copy.confirm }))
    const { rerender } = render(<Handoff {...props} view={manual} />)

    open()
    expect(dialog()).not.toBeNull()
    rerender(<Handoff {...props} view={{ ...manual, destination: { ...manual.destination! } }} />)
    expect(dialog()).not.toBeNull()
    rerender(<Handoff {...props} view={next} />)
    expect(dialog()).toBeNull()
    rerender(<Handoff {...props} view={manual} />)
    expect(dialog()).toBeNull()
    expect(onDeliver).not.toHaveBeenCalled()

    open()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: copy.confirmLabel }))
    })
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('confirm-manual')
  })
})
