import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { GetProcessRunSlotsResponse } from '../../../headless/api/generated/types.gen'
import { RUN_SLOTS_COPY } from '../../../headless/utils/runSlotsConstants'

import { RunSlotsCluster } from './RunSlotsChip'

type Row = GetProcessRunSlotsResponse['waiting'][number]

const row = (runId: string, position: number, title: string, projectId = 'thefactory-ui'): Row => ({
  runId,
  scope: { kind: 'project', projectId },
  projectId,
  title,
  position,
})

const QUEUED: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 7,
  waiting: [row('ahead', 1, 'Land the notes'), row('this', 2, 'Inspect the queue')],
  planningWaiting: [row('plan', 1, 'Plan the queue', 'thefactory-backend')],
}

const EMPTY: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 3,
  waiting: [],
  planningWaiting: [],
}

function shown(props: {
  snapshot?: GetProcessRunSlotsResponse
  loading?: boolean
  error?: string
  defaultOpen?: boolean
}) {
  return render(
    <RunSlotsCluster runId="this" {...props}>
      {({ chip, panel }) => (
        <div>
          <span>Parked</span>
          {chip}
          {panel}
        </div>
      )}
    </RunSlotsCluster>,
  )
}

afterEach(cleanup)

describe('Run slots chip', () => {
  it('opens from the keyboard, and Escape returns focus to the chip', () => {
    shown({ snapshot: QUEUED })
    const chip = screen.getByRole('button', { name: 'Run slots, 7/10 · 2nd in line' })
    chip.focus()
    fireEvent.keyDown(chip, { key: 'Enter' })
    const close = screen.getByRole('button', { name: RUN_SLOTS_COPY.close })
    expect(document.activeElement).toBe(close)
    expect(screen.getByRole('region', { name: RUN_SLOTS_COPY.waitingHeading })).toBeTruthy()
    expect(screen.getByText(RUN_SLOTS_COPY.thisRun)).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: RUN_SLOTS_COPY.chip })).toBeNull()
    expect(document.activeElement).toBe(chip)
  })

  it('opens from Space', () => {
    shown({ snapshot: QUEUED })
    const chip = screen.getByRole('button', { name: 'Run slots, 7/10 · 2nd in line' })
    fireEvent.keyDown(chip, { key: ' ' })
    expect(screen.getByRole('region', { name: RUN_SLOTS_COPY.planningHeading })).toBeTruthy()
  })

  it('returns focus to the chip from the close control', () => {
    shown({ snapshot: QUEUED })
    const chip = screen.getByRole('button', { name: 'Run slots, 7/10 · 2nd in line' })
    chip.focus()
    fireEvent.click(chip)
    fireEvent.click(screen.getByRole('button', { name: RUN_SLOTS_COPY.close }))
    expect(document.activeElement).toBe(chip)
    expect(screen.queryByRole('region', { name: RUN_SLOTS_COPY.chip })).toBeNull()
  })

  it('shows loading with no count', () => {
    shown({ loading: true })
    const chip = screen.getByRole('button', { name: RUN_SLOTS_COPY.loadingName })
    expect(chip.textContent).toBe(RUN_SLOTS_COPY.chip)
    expect(chip.textContent).not.toMatch(/\d+\//)
    fireEvent.click(chip)
    expect(screen.getByText(RUN_SLOTS_COPY.loading)).toBeTruthy()
    expect(screen.queryByText(RUN_SLOTS_COPY.empty)).toBeNull()
  })

  it('shows an empty queue', () => {
    shown({ snapshot: EMPTY, defaultOpen: true })
    expect(screen.getByRole('button', { name: 'Run slots, 3/10' })).toBeTruthy()
    expect(screen.getByText(RUN_SLOTS_COPY.empty)).toBeTruthy()
    expect(screen.queryByRole('region', { name: RUN_SLOTS_COPY.waitingHeading })).toBeNull()
  })

  it('shows an error and no invented count', () => {
    shown({ error: RUN_SLOTS_COPY.readFailed })
    const chip = screen.getByRole('button', { name: RUN_SLOTS_COPY.unavailableName })
    expect(chip.textContent).not.toMatch(/\d+\//)
    fireEvent.click(chip)
    expect(screen.getByRole('alert').textContent).toBe(RUN_SLOTS_COPY.readFailed)
    expect(screen.queryByText(RUN_SLOTS_COPY.empty)).toBeNull()
  })
})
