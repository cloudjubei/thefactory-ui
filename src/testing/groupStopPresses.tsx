import type { ComponentType } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessGroupRun } from 'thefactory-tools/types'
import { expect, it, vi } from 'vitest'

import {
  PARK_ANSWERS_COPY,
  PROCESS_GROUP_LEG_SETTINGS_COPY,
  PROCESS_GROUP_STOP_CONFIRM_COPY,
  type ProcessGroupStopAnswerInput,
} from '../headless'

type StopProps = {
  group: ProcessGroupRun
  onResume: (input: ProcessGroupStopAnswerInput) => Promise<boolean>
  onLegSettings?: () => void
}

const stopped = (
  reason: NonNullable<ProcessGroupRun['park']>['reason'],
  status: ProcessGroupRun['legs'][number]['status'],
): ProcessGroupRun => ({
  id: 'g1',
  groupId: 'recipes',
  title: 'Save a recipe',
  status: 'parked',
  legs: [{ id: 'web', projectId: 'web', storyId: 's', title: 'Save', dependsOn: [], status }],
  park: { reason, legId: 'web', message: 'web stopped.', parkedAt: 1 },
  startedAt: 0,
  updatedAt: 0,
})

const button = (name: string) => screen.getByRole('button', { name })
const press = (name: string, at = 0) =>
  act(async () => void fireEvent.click(screen.getAllByRole('button', { name })[at]!))
const NOTE = 'Remove the old copy.'

/** A group run's stop, answered as a run's is, on either platform. */
export function groupStopPresses(Stop: ComponentType<StopProps>): void {
  const show = (group: ProcessGroupRun, taken = true, onLegSettings?: () => void) => {
    const onResume = vi.fn(async () => taken)
    render(<Stop group={group} onResume={onResume} {...(onLegSettings ? { onLegSettings } : {})} />)
    return onResume
  }

  it('sends the answer pressed at once, with no field open', async () => {
    const onResume = show(stopped('leg-failed', 'failed'))
    expect(screen.queryByRole('textbox')).toBeNull()
    await press('Skip this leg')
    expect(onResume.mock.calls).toEqual([[{ choice: 'skip-leg', parkedAt: 1 }]])
  })

  it('sends a note with the answer it was added to, and none with another', async () => {
    const onResume = show(stopped('leg-failed', 'failed'), false)
    await press(PARK_ANSWERS_COPY.addNote)
    fireEvent.change(screen.getByLabelText('What should the agent know?'), {
      target: { value: NOTE },
    })
    await press('Skip this leg')
    await press('Run this leg again')
    expect(onResume.mock.calls).toEqual([
      [{ choice: 'skip-leg', parkedAt: 1 }],
      [{ choice: 'retry-leg', parkedAt: 1, note: NOTE }],
    ])
  })

  it('keeps the note when the answer was refused, and closes it once it was taken', async () => {
    let taken = false
    const onResume = vi.fn(async () => taken)
    render(<Stop group={stopped('leg-failed', 'failed')} onResume={onResume} />)
    await press(PARK_ANSWERS_COPY.addNote, 1)
    const field = () => screen.queryByLabelText('A note to keep with this decision')
    fireEvent.change(field()!, { target: { value: NOTE } })
    await press('Skip this leg')
    expect((field() as HTMLTextAreaElement).value).toBe(NOTE)
    taken = true
    await press('Skip this leg')
    expect(field()).toBeNull()
  })

  it('asks before it stops the group run', async () => {
    const onResume = show(stopped('leg-failed', 'failed'))
    await press('Stop the group run')
    expect(onResume).not.toHaveBeenCalled()
    await press(PROCESS_GROUP_STOP_CONFIRM_COPY.confirm)
    expect(onResume.mock.calls).toEqual([[{ choice: 'abandon', parkedAt: 1 }]])
  })

  it('tries a failed merge again the way picked beside it', async () => {
    const onResume = show(stopped('integration-failed', 'integration-failed'))
    fireEvent.click(screen.getByRole('radio', { name: 'One commit' }))
    await press('Try again')
    expect(onResume.mock.calls).toEqual([
      [{ choice: 'retry-integration', parkedAt: 1, integration: { web: 'squash' } }],
    ])
  })

  it('offers the settings of a leg that could not start', async () => {
    const onLegSettings = vi.fn()
    show(stopped('leg-start-failed', 'start-failed'), true, onLegSettings)
    await press(PROCESS_GROUP_LEG_SETTINGS_COPY.parkAction)
    expect(onLegSettings).toHaveBeenCalledTimes(1)
    expect(button('Run this leg again')).toBeTruthy()
  })
}
