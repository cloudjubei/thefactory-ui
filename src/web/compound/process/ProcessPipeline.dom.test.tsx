import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ProcessRun } from 'thefactory-tools/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./RunSlotsChip', () => ({ useRunSlotsChrome: () => ({ chip: null, panel: null }) }))

import { fakeGoalLoopScene, fakeGoalRoundRun } from '../../../fakeBackend/fixtures/goalLoops'
import { FAKE_GOAL_LOOP_NOW as NOW } from '../../../fakeBackend/fixtures/goalLoopConstants'
import { PROCESS_TURN_LIMIT_EDIT_LABEL, processRunManagerView } from '../../../headless'
import { processRunModelChipView } from '../../../headless/utils/runModelChange'
import { processManagerBudgetView } from '../../../headless/utils/processManagerBudgetView'
import { RunHead } from './ProcessPipeline'

class StillResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
beforeEach(() => vi.stubGlobal('ResizeObserver', StillResizeObserver))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const LOOP = fakeGoalLoopScene('working', { now: NOW }).loop!
/** The run of a round while its agent builds: once it is measured, its run is over. */
const ROUND = fakeGoalRoundRun({ ...LOOP, live: { ...LOOP.live!, step: 'Build' } }, NOW)!
const { goalRound: _goalRound, ...ORDINARY } = ROUND

function show(run: ProcessRun) {
  const manager = processRunManagerView(run, NOW)
  const onCancel = vi.fn()
  const onOpenLoop = vi.fn()
  render(
    <RunHead
      run={run}
      stopHolder={undefined}
      depth={0}
      now={NOW}
      onCrumb={vi.fn()}
      onCancel={onCancel}
      onSetTurnLimit={vi.fn(async () => true)}
      onOpenLoop={onOpenLoop}
      model={{ view: processRunModelChipView(run), chip: 'the app’s own chooser' }}
      manager={{ view: manager, budget: processManagerBudgetView(run, undefined) }}
    />,
  )
  return { onCancel, onOpenLoop, manager }
}

/** What the header lets a person do to the run itself. */
const offered = (managerLabel: string) => ({
  stop: screen.queryByRole('button', { name: 'Stop the run' }) !== null,
  turns: screen.queryByRole('button', { name: PROCESS_TURN_LIMIT_EDIT_LABEL }) !== null,
  model: screen.queryByText('the app’s own chooser') !== null,
  manager: screen.queryByText(managerLabel) !== null,
})

describe('RunHead', () => {
  it('stops and sets an ordinary run', () => {
    const { onCancel, manager } = show(ORDINARY)
    expect(offered(manager.label)).toEqual({ stop: true, turns: true, model: true, manager: true })
    fireEvent.click(screen.getByRole('button', { name: 'Stop the run' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('leaves a goal loop’s round to its loop, and leads there', () => {
    const { onOpenLoop, manager } = show(ROUND)
    expect(offered(manager.label)).toEqual({
      stop: false,
      turns: false,
      model: false,
      manager: false,
    })
    fireEvent.click(screen.getByTitle('Back to the loop'))
    expect(onOpenLoop).toHaveBeenCalledTimes(1)
  })
})
