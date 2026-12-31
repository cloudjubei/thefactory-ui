import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { goalAgentsLine } from '../../../headless/utils/goalLoopAgents'
import { goalLoopDashboard } from '../../../headless/utils/goalLoopView'
import { GOAL_NOW, goalLoop, goalLoopAtWork } from '../../../headless/utils/testUtils/goalLoopFakes'
import GoalLoopHeader from './GoalLoopHeader'

afterEach(cleanup)

const nothing = () => {}
const open = vi.fn()

function show(loop: Parameters<typeof goalLoopDashboard>[0]): void {
  const line = goalAgentsLine(loop, { now: GOAL_NOW, isUnsaved: false })
  render(
    <GoalLoopHeader
      header={goalLoopDashboard(loop, { now: GOAL_NOW }).header}
      {...(line ? { agents: { line, open } } : {})}
      onRequestStop={nothing}
      onConfirmStop={nothing}
      onCancelStop={nothing}
      onStartAgain={nothing}
      onNewLoop={nothing}
    />,
  )
}

describe('the agent’s chip in a loop’s header', () => {
  it('opens the agents, and pins nothing of its own over them', () => {
    show(goalLoopAtWork())
    const chip = screen.getByRole('button', { name: /^Agent .*Show the agents$/ })
    expect(chip.title).toBe('Show the agents')
    fireEvent.click(chip.querySelector('span')!)
    expect(open).toHaveBeenCalledOnce()
    expect(document.body.textContent).not.toContain('Ran on')
  })

  it('says what the loop ran on once it reached its target', () => {
    show(goalLoop({ state: 'reached' }))
    expect(screen.queryByRole('button', { name: /Show the agents/ })).toBeNull()
    fireEvent.click(screen.getByText('gpt-5'))
    expect(document.body.textContent).toContain('Ran on')
  })
})
