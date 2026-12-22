import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GetProcessRunSlotsResponse } from '../../../headless/api/generated/types.gen'
import { RUN_SLOTS_COPY } from '../../../headless/utils/runSlotsConstants'

vi.mock('react-native', async () => (await import('../supervisor/nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/BottomSheet', () => ({
  default: ({
    isOpen,
    onClose,
    title,
    children,
  }: {
    isOpen: boolean
    onClose: () => void
    title?: string
    children: ReactNode
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <button type="button" onClick={onClose}>
          Dismiss
        </button>
        {children}
      </div>
    ) : null,
}))

import { RunSlotsChip } from './RunSlotsChip'

type Row = GetProcessRunSlotsResponse['waiting'][number]

const project = (runId: string, position: number, title: string): Row => ({
  runId,
  scope: { kind: 'project', projectId: 'thefactory-ui' },
  projectId: 'thefactory-ui',
  title,
  position,
})

const group = (runId: string, position: number, title: string): Row => ({
  runId,
  scope: { kind: 'group', groupId: 'shop' },
  title,
  position,
})

const BOTH: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 7,
  waiting: [project('ahead', 1, 'Land the notes'), project('this', 2, 'Inspect the queue')],
  planningWaiting: [group('plan', 1, 'Plan the queue')],
}

afterEach(cleanup)

describe('RunSlotsChip', () => {
  it('opens the sheet on the two waiting sections and highlights this run', () => {
    render(<RunSlotsChip runId="this" fixture={{ snapshot: BOTH }} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Run slots, 7/10 · 2nd in line' }))
    const sheet = screen.getByRole('dialog', { name: RUN_SLOTS_COPY.chip })
    expect(sheet).toBeTruthy()
    expect(screen.getByLabelText(RUN_SLOTS_COPY.waitingHeading)).toBeTruthy()
    expect(screen.getByLabelText(RUN_SLOTS_COPY.planningHeading)).toBeTruthy()
    expect(screen.getByText('Inspect the queue')).toBeTruthy()
    expect(screen.getByText('Plan the queue')).toBeTruthy()
    expect(screen.getByText(RUN_SLOTS_COPY.thisRun)).toBeTruthy()
    expect(screen.getByText('Group shop')).toBeTruthy()
  })
})
