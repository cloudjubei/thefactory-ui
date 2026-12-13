import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('./nativeTestMocks')).reactNativeMock)
vi.mock('../../icons', async () => (await import('./nativeTestIcons')).nativeIconsMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import { fakeSupervisor } from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorAskCard from './SupervisorAskCard'

afterEach(cleanup)

const ask = () => fakeSupervisor(() => vi.fn()).view!.asks[0]!

describe('SupervisorAskCard (native)', () => {
  it('shows the run, where it stopped, the question and the recommended answer, read only', () => {
    render(<SupervisorAskCard ask={ask()} />)
    expect(screen.getByText('Queue panel')).toBeTruthy()
    expect(screen.getByText('main fails its own checks. Fix main first, or carry on?')).toBeTruthy()
    expect(screen.getByText('Recommended')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('answers, and opens its run from Open run', () => {
    const onAnswer = vi.fn()
    const onOpenRun = vi.fn()
    render(<SupervisorAskCard ask={ask()} onAnswer={onAnswer} onOpenRun={onOpenRun} />)
    fireEvent.click(screen.getByRole('button', { name: 'Carry on' }))
    expect(onAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'r2' }),
      expect.objectContaining({ choice: 'continue' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Open run' }))
    expect(onOpenRun).toHaveBeenCalledWith('r2', { kind: 'project', projectId: 'tools' })
  })

  it('shows an answer’s note and the tool calls waiting', () => {
    const base = ask()
    render(
      <SupervisorAskCard
        ask={{ ...base, toolAsks: 1, answers: [{ ...base.answers[0]!, note: 'Fix first' }] }}
      />,
    )
    expect(screen.getByText('— Fix first')).toBeTruthy()
    expect(screen.getByText('1 tool call waits for approval')).toBeTruthy()
  })

  it('flags work its agent found already built, the full text a press away', () => {
    const base = ask()
    render(
      <SupervisorAskCard
        ask={{
          ...base,
          finding: {
            kind: 'already-built' as const,
            source: 'plan' as const,
            lead: 'Already built',
            line: 'Shipped on dev in 4f2a.',
            detail: 'Commit 4f2a sends images to each CLI.',
            options: [],
            evidence: [],
          },
        }}
      />,
    )
    expect(screen.getByText('Already built')).toBeTruthy()
    expect(screen.getByText('Shipped on dev in 4f2a.')).toBeTruthy()
    expect(screen.queryByText('Commit 4f2a sends images to each CLI.')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Why' }))
    expect(screen.getByText('Commit 4f2a sends images to each CLI.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Less' }))
    expect(screen.queryByText('Commit 4f2a sends images to each CLI.')).toBeNull()
  })

  it('shows what its agent found with nothing to open when the line says it all', () => {
    const base = ask()
    render(
      <SupervisorAskCard
        ask={{
          ...base,
          finding: {
            kind: 'act' as const,
            source: 'manager' as const,
            lead: 'Did',
            line: 'Approving stands.',
            options: [],
            evidence: [],
          },
        }}
      />,
    )
    expect(screen.getByText('Did')).toBeTruthy()
    expect(screen.getByText('Approving stands.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Why' })).toBeNull()
  })
})
