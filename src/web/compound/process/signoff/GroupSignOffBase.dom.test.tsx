import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  SIGN_OFF_BASE_STANDING_COPY,
  type GroupSignOffLayout,
  type GroupSignOffRepoRow,
  type GroupSignOffScreen,
} from '../../../../headless'
import NativeBoard from '../../../../native/compound/process/signoff/GroupSignOff'
import WebBoard, { type GroupSignOffProps } from './GroupSignOff'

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
  ActivityIndicator: () => null,
  Pressable: ({ children, onPress }: { children: ReactNode; onPress?: () => void }) => (
    <div onClick={onPress}>{children}</div>
  ),
}))
vi.mock('../../../../native/hooks/useNativeTheme', async () => {
  const { nativeLightTheme, nativeLightStatus } = await import('../../../../tokens/native')
  return { useNativeTheme: () => ({ theme: nativeLightTheme, status: nativeLightStatus }) }
})
vi.mock('../../../../native/icons', () => ({
  IconChevronDown: () => null,
  IconChevronRight: () => null,
}))
vi.mock('../../../../native/compound/process/SignOffAttachment', () => ({
  default: () => null,
}))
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

const conflicting: GroupSignOffRepoRow = {
  legId: 'leg-1',
  projectId: 'backend',
  name: 'Backend',
  storyTitle: 'Backend leg',
  badge: { label: 'Ready', tone: 'review' },
  busy: false,
  base: {
    state: 'conflicts',
    badge: { label: 'Conflicts with develop', tone: 'stuck' },
    text: 'Bringing develop in conflicts in src/a.ts.',
    files: ['src/a.ts'],
    bringIn: {
      label: SIGN_OFF_BASE_STANDING_COPY.bringIn('develop'),
      detail: 'An agent brings the base in.',
      busy: false,
    },
  },
}

const clean: GroupSignOffRepoRow = {
  legId: 'leg-2',
  projectId: 'ui',
  name: 'UI',
  storyTitle: 'UI leg',
  badge: { label: 'Ready', tone: 'review' },
  busy: false,
}

const deciding: GroupSignOffScreen = {
  stop: 'now',
  stops: {},
  phase: 'deciding',
  badge: { label: 'Sign off', tone: 'review' },
  title: 'Group sign-off',
  line: 'Every repo is finished. One decision covers them all.',
  tickets: [],
  repos: [conflicting, clean],
  choices: [],
  sendBack: [],
  canRetry: false,
  canBringInPushed: false,
  filed: [],
  unsaved: [],
  leftForYou: { clean: true, line: 'Nothing is left for you.' },
}

const handingOff: GroupSignOffScreen = {
  ...deciding,
  phase: 'review-handoff',
  reviewHandoff: { tracking: true, delivery: 'manual-confirmed', problems: [] },
}

const submitted: GroupSignOffScreen = { ...deciding, phase: 'submitted' }

const noop = () => undefined
const props: Omit<GroupSignOffProps, 'screen' | 'layout'> = {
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
}

const layouts: readonly GroupSignOffLayout[] = ['decision-first', 'repo-folds', 'side-by-side']
const cases = [deciding, handingOff, submitted].flatMap((board) =>
  layouts.map((layout) => ({ board, layout })),
)

describe.each([
  { platform: 'web', Board: WebBoard },
  { platform: 'native', Board: NativeBoard },
])('$platform group sign-off base standing', ({ Board }) => {
  it.each(cases)(
    'shows a conflicting repo once with Bring in <base> on a $board.phase board laid out $layout',
    ({ board, layout }) => {
      const onResolveBase = vi.fn(async () => true)
      render(<Board {...props} screen={board} layout={layout} onResolveBase={onResolveBase} />)
      expect(screen.getAllByText('Conflicts with develop')).toHaveLength(1)
      expect(screen.getAllByText('Bringing develop in conflicts in src/a.ts.')).toHaveLength(1)
      const bringIn = screen.getAllByRole('button', { name: 'Bring in develop' })
      expect(bringIn).toHaveLength(1)
      fireEvent.click(bringIn[0]!)
      expect(onResolveBase).toHaveBeenCalledExactlyOnceWith('leg-1')
    },
  )
})

describe('web side-by-side group sign-off base standing', () => {
  it('shows the picked repo base standing under the repo tabs', () => {
    const onResolveBase = vi.fn(async () => true)
    render(
      <WebBoard
        {...props}
        screen={{ ...deciding, repos: [clean, conflicting] }}
        layout="side-by-side"
        onResolveBase={onResolveBase}
      />,
    )
    expect(screen.queryByText('Conflicts with develop')).toBeNull()
    fireEvent.click(screen.getByRole('tab', { name: /Backend/ }))
    expect(screen.getByRole('tablist').textContent).not.toContain('Conflicts with develop')
    fireEvent.click(screen.getByRole('button', { name: 'Bring in develop' }))
    expect(onResolveBase).toHaveBeenCalledExactlyOnceWith('leg-1')
  })
})
