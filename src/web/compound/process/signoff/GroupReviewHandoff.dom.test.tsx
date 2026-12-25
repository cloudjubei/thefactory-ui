import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GROUP_REVIEW_HANDOFF_TEXT as copy,
  type GroupReviewHandoffView,
  type GroupSignOffScreen,
  StopDrafts,
} from '../../../../headless'
import { SIGN_OFF_OUTPUTS_EMPTY } from '../../../../headless/hooks/signOffOutputsStore'
import { groupReviewHandoffView } from '../../../../headless/utils/groupSignOff'
import NativeHandoff from '../../../../native/compound/process/signoff/GroupReviewHandoff'
import NativeBoard from '../../../../native/compound/process/signoff/GroupSignOff'
import NativeUnsentStopWords from '../../../../native/compound/process/UnsentStopWords'
import UnsentStopWords from '../UnsentStopWords'
import WebHandoff from './GroupReviewHandoff'
import WebBoard, { type GroupSignOffProps } from './GroupSignOff'

vi.mock('../../../../native/compound/process/SignOffAttachedFiles', () => ({ default: () => null }))
vi.mock('../../../../native/compound/process/SignOffAttachmentAdd', () => ({ default: () => null }))
vi.mock('../../../../native/compound/process/SignOffAttachment', () => ({ default: () => null }))
vi.mock('react-native', () => ({
  View: ({
    children,
    accessibilityLabel,
  }: {
    children: ReactNode
    accessibilityLabel?: string
  }) => <div aria-label={accessibilityLabel}>{children}</div>,
  useWindowDimensions: () => ({ width: 390 }),
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  Linking: { openURL: vi.fn() },
}))
vi.mock('../../../../native/hooks/useNativeTheme', async () => {
  const { nativeLightTheme, nativeLightStatus } = await import('../../../../tokens/native')
  return { useNativeTheme: () => ({ theme: nativeLightTheme, status: nativeLightStatus }) }
})
// Keep the real boards and card, but avoid loading unrelated native controls in jsdom.
vi.mock('../../../../native/icons', () => ({}))
vi.mock('../../../../native/primitives/SegmentedControl', () => ({ default: () => null }))
vi.mock('../../../../native/compound/chips/TicketChip', () => ({ default: () => null }))
vi.mock('../../../../native/compound/process/ParkAnswers', () => ({ default: () => null }))
vi.mock('../../../../native/compound/process/ParkNoteComposer', () => ({ default: () => null }))
vi.mock('../../../../native/compound/process/signoff/SignOffOutputPanel', () => ({
  default: () => null,
}))
vi.mock('../../../../native/primitives/Alert', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  useAlertTextStyle: () => ({}),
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
vi.mock('../../../../native/primitives/Input', () => ({
  Input: ({
    value,
    placeholder,
    onChangeText,
  }: {
    value: string
    placeholder: string
    onChangeText: (text: string) => void
  }) => (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChangeText(event.target.value)}
    />
  ),
}))
vi.mock('../../../../native/primitives/Modal', () => ({
  ConfirmDialog: ({
    isOpen,
    title,
    confirmLabel,
    onConfirm,
    children,
  }: {
    isOpen: boolean
    title: string
    confirmLabel: string
    onConfirm: () => void
    children?: ReactNode
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        {children}
        <button onClick={onConfirm}>{confirmLabel}</button>
      </div>
    ) : null,
}))

afterEach(cleanup)

const manual: GroupReviewHandoffView = {
  action: 'confirm-manual',
  ownPost: true,
  delivery: 'manual-only',
  text: 'Please review the PRs',
  destination: { label: '#engineering', url: 'https://app.slack.com/archives/C1' },
  problems: [],
}

describe.each([
  { platform: 'web', Board: WebBoard },
  { platform: 'native', Board: NativeBoard },
])('$platform group sign-off board', ({ Board }) => {
  it('uses Review status once tracking starts and keeps it at verified completion', () => {
    const noop = () => undefined
    const props: Omit<GroupSignOffProps, 'screen'> = {
      outputs: [],
      outputActions: {
        startEdit: noop,
        changeDraft: noop,
        cancelEdit: noop,
        saveDraft: async () => false,
        keepEdit: async () => false,
        rewrite: async () => false,
      },
      onDecide: async () => false,
      onRetry: async () => false,
      onOpenRun: noop,
      renderEvidence: () => null,
      layout: 'decision-first',
    }
    const decision: GroupSignOffScreen = {
      stop: 'now',
      stops: {},
      phase: 'deciding',
      badge: { label: 'Sign off', tone: 'review' },
      title: 'Group sign-off',
      line: 'Every repo is finished. One decision covers them all.',
      tickets: [],
      repos: [],
      reviewHandoff: manual,
      choices: [],
      sendBack: [],
      canRetry: false,
      canBringInPushed: false,
      filed: [],
      recording: {
        script: [],
        extras: [],
        videos: [],
        needsLoomForSlack: false,
        reportOnly: false,
        editable: false,
      },
      unsaved: [],
      leftForYou: { clean: true, line: 'Nothing is left for you.' },
    }
    const awaiting: GroupSignOffScreen = {
      ...decision,
      phase: 'review-handoff',
      badge: { label: 'Awaiting review', tone: 'review' },
      line: '1 of 2 required pull requests verified merged.',
      reviewHandoff: { tracking: true, delivery: 'manual-confirmed', problems: [] },
    }
    const completed: GroupSignOffScreen = {
      ...awaiting,
      badge: { label: 'Completed', tone: 'done' },
      line: '2 of 2 required pull requests verified merged.',
    }
    const { rerender } = render(<Board {...props} screen={decision} />)
    expect(screen.getByLabelText('Needs you')).toBeTruthy()
    expect(screen.getByText('Needs you')).toBeTruthy()

    rerender(<Board {...props} screen={awaiting} />)
    expect(screen.getByText('Awaiting review')).toBeTruthy()
    expect(screen.queryByLabelText('Needs you')).toBeNull()
    expect(screen.getByLabelText('Review status')).toBeTruthy()
    expect(screen.getByText('Review status')).toBeTruthy()

    rerender(<Board {...props} screen={completed} />)
    expect(screen.getByText('Completed')).toBeTruthy()
    expect(screen.getByText('2 of 2 required pull requests verified merged.')).toBeTruthy()
    expect(screen.getByText('Nothing is left for you.')).toBeTruthy()
    expect(screen.queryByText('Needs you')).toBeNull()
    expect(screen.getByLabelText('Review status')).toBeTruthy()
    expect(screen.getByText('Review status')).toBeTruthy()
  })
})

describe.each([
  { platform: 'web', Handoff: WebHandoff },
  { platform: 'native', Handoff: NativeHandoff },
])('$platform Slack handoff', ({ Handoff }) => {
  it('disables Send and Retry until the preview refresh finishes', () => {
    const onDeliver = vi.fn(async () => true)
    const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
    const ready: GroupReviewHandoffView = { ...manual, action: 'send', delivery: 'ready' }
    const { rerender } = render(<Handoff {...props} view={{ ...ready, previewRefreshing: true }} />)
    const send = screen.getByRole('button', { name: copy.send })
    expect(send.hasAttribute('disabled')).toBe(true)
    fireEvent.click(send)
    rerender(
      <Handoff {...props} view={{ ...ready, delivery: 'failed', previewRefreshing: true }} />,
    )
    const retry = screen.getByRole('button', { name: copy.retry })
    expect(retry.hasAttribute('disabled')).toBe(true)
    fireEvent.click(retry)
    expect(onDeliver).not.toHaveBeenCalled()

    rerender(<Handoff {...props} view={{ ...ready, text: 'Updated preview' }} />)
    fireEvent.click(screen.getByRole('button', { name: copy.send }))
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('send')
  })

  it('disables Copy and Confirm posted and dismisses an open confirmation during refresh', () => {
    const onDeliver = vi.fn(async () => true)
    const props = { busy: false, acting: undefined, onDeliver, onCopy: undefined }
    const { rerender } = render(<Handoff {...props} view={manual} />)
    fireEvent.click(screen.getByRole('button', { name: copy.confirm }))
    expect(screen.getByRole('dialog', { name: copy.confirmTitle })).toBeTruthy()

    rerender(<Handoff {...props} view={{ ...manual, previewRefreshing: true }} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: copy.copy }).hasAttribute('disabled')).toBe(true)
    const confirm = screen.getByRole('button', { name: copy.confirm })
    expect(confirm.hasAttribute('disabled')).toBe(true)
    fireEvent.click(confirm)
    expect(onDeliver).not.toHaveBeenCalled()

    // Even an unchanged read must not reopen the dismissed confirmation.
    rerender(<Handoff {...props} view={manual} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(<Handoff {...props} view={{ ...manual, text: 'Updated preview' }} />)
    expect(screen.getByText('Updated preview')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: copy.confirm }))
    fireEvent.click(screen.getByRole('button', { name: copy.confirmLabel }))
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('confirm-manual', '')
  })

  it('only copies the fresh Slack text after a failed preview read and reconnect', async () => {
    const onCopy = vi.fn(async () => true)
    vi.stubGlobal(
      'navigator',
      Object.create(navigator, { clipboard: { value: { writeText: onCopy } } }),
    )
    try {
      const onDeliver = vi.fn(async () => true)
      const props = { busy: false, acting: undefined, onDeliver, onCopy }
      const preview = (text: string, recordingBusy: 'link' | undefined, readError: string | null) =>
        groupReviewHandoffView(
          {
            canDecide: true,
            reviewHandoff: { offered: true, delivery: 'manual-only', problems: [], text },
          },
          { ...SIGN_OFF_OUTPUTS_EMPTY, acting: undefined, recordingBusy, readError },
        )!
      const { rerender } = render(<Handoff {...props} view={preview('Old text', 'link', null)} />)
      rerender(<Handoff {...props} view={preview('Old text', undefined, 'Offline')} />)
      const copyButton = () => screen.getByRole('button', { name: copy.copy })
      expect(copyButton().hasAttribute('disabled')).toBe(true)
      expect(screen.queryByText('Old text')).toBeNull()
      fireEvent.click(copyButton())
      expect(onCopy).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: copy.confirm }).hasAttribute('disabled')).toBe(true)

      rerender(<Handoff {...props} view={preview('Fresh text', undefined, null)} />)
      expect(copyButton().hasAttribute('disabled')).toBe(false)
      await act(async () => {
        fireEvent.click(copyButton())
      })
      expect(onCopy).toHaveBeenCalledExactlyOnceWith('Fresh text')
      expect(onDeliver).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('shows Copied only for the exact text on screen', async () => {
    const onCopy = vi.fn(async () => true)
    vi.stubGlobal(
      'navigator',
      Object.create(navigator, { clipboard: { value: { writeText: onCopy } } }),
    )
    try {
      const props = { busy: false, acting: undefined, onDeliver: undefined, onCopy }
      const { rerender } = render(<Handoff {...props} view={{ ...manual, text: 'Text A' }} />)
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: copy.copy }))
      })
      expect(onCopy).toHaveBeenCalledExactlyOnceWith('Text A')
      expect(screen.getByText(copy.copied)).toBeTruthy()

      rerender(<Handoff {...props} view={{ ...manual, text: 'Text A', previewRefreshing: true }} />)
      expect(screen.queryByText(copy.copied)).toBeNull()
      rerender(<Handoff {...props} view={{ ...manual, text: 'Text B' }} />)
      expect(screen.getByText('Text B')).toBeTruthy()
      expect(screen.queryByText(copy.copied)).toBeNull()

      onCopy.mockRejectedValueOnce(new Error('Denied'))
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: copy.copy }))
      })
      expect(screen.getByText(copy.copyFailed)).toBeTruthy()
      rerender(<Handoff {...props} view={{ ...manual, text: 'Text C' }} />)
      expect(screen.queryByText(copy.copyFailed)).toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })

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
    expect(onDeliver).toHaveBeenCalledExactlyOnceWith('confirm-manual', '')
  })
})

it.each([
  ['web', WebHandoff, UnsentStopWords],
  ['native', NativeHandoff, NativeUnsentStopWords],
])(
  'says nothing on %s once the person’s own post was recorded with its link',
  async (_, Handoff, Unsent) => {
    const link = 'https://shop.slack.test/archives/C1/p1'
    const at = (stop: string | undefined) => (
      <StopDrafts stop={stop}>
        <Unsent />
        {stop ? <Handoff {...handoff} /> : null}
      </StopDrafts>
    )
    let end = (_: boolean) => {}
    const onDeliver = vi.fn(() => new Promise<boolean>((resolve) => (end = resolve)))
    const handoff = {
      view: manual,
      busy: false,
      acting: undefined,
      onDeliver,
      onCopy: async () => undefined,
    }
    const { rerender } = render(at('first'))
    fireEvent.click(screen.getByRole('button', { name: copy.confirm }))
    fireEvent.change(screen.getByPlaceholderText(copy.ownPostLinkPlaceholder), {
      target: { value: link },
    })
    fireEvent.click(screen.getByRole('button', { name: copy.confirmLabel }))
    expect(onDeliver).toHaveBeenCalledWith('confirm-manual', link)
    rerender(at(undefined))
    await act(async () => end(true))
    expect(document.body.textContent).not.toContain(link)
  },
)
