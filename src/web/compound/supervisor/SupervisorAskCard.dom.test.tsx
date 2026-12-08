import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeSupervisor } from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorAskCard from './SupervisorAskCard'

afterEach(cleanup)

const ask = () => fakeSupervisor(() => vi.fn()).view!.asks[0]!

describe('SupervisorAskCard', () => {
  it('shows the run, where it stopped, the question and the recommended answer first', () => {
    render(<SupervisorAskCard ask={ask()} />)
    expect(screen.getByText('Queue panel')).toBeTruthy()
    expect(screen.getByText('tools · Implement')).toBeTruthy()
    expect(screen.getByText('main fails its own checks. Fix main first, or carry on?')).toBeTruthy()
    expect(screen.getByText('Recommended')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('answers with a ready answer', () => {
    const onAnswer = vi.fn()
    render(<SupervisorAskCard ask={ask()} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByRole('button', { name: /Carry on/ }))
    expect(onAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'r2' }),
      expect.objectContaining({ choice: 'continue', recommended: false }),
    )
  })

  it('opens its run from Open run', () => {
    const onOpenRun = vi.fn()
    render(<SupervisorAskCard ask={ask()} onOpenRun={onOpenRun} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open run' }))
    expect(onOpenRun).toHaveBeenCalledWith('r2', { kind: 'project', projectId: 'tools' })
  })

  it('shows an answer’s note and the tool calls waiting', () => {
    const base = ask()
    render(
      <SupervisorAskCard
        ask={{
          ...base,
          toolAsks: 2,
          answers: [{ ...base.answers[0]!, note: 'A base-fix run first' }],
        }}
      />,
    )
    expect(screen.getByText('— A base-fix run first')).toBeTruthy()
    expect(screen.getByText('2 tool calls wait for approval')).toBeTruthy()
  })
})
