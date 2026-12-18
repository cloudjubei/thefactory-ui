import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

type PipelineProps = {
  runId: string
  onOpenRun?: (runId: string, projectId: string | undefined) => void
}

const seen = vi.hoisted(() => ({ pipelines: [] as PipelineProps[] }))

vi.mock('../../headless', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../headless')>()),
  useProcessGroupRuns: () => ({ isLoaded: true, current: [], history: [] }),
  useOwnerTools: () => ({ toolsProject: { id: 'tools' }, label: 'Group tools' }),
  useProcessRuns: () => ({ current: [], history: [] }),
  useProcessStopClock: () => 0,
  useProcessRunChatNews: () => new Map(),
  useAppSettings: () => ({ settings: { notifications: { badgeColors: { processes: 'red' } } } }),
  processRunAttentionSections: () => [{ id: 'working' }],
}))
vi.mock('../compound/process/ProcessPipeline', () => ({
  default: (props: PipelineProps) => {
    seen.pipelines.push(props)
    return <p>pipeline {props.runId}</p>
  },
}))
vi.mock('../compound/process/ProcessGroupPipeline', () => ({
  default: ({ onOpenLegRun }: { onOpenLegRun: (runId: string) => void }) => (
    <button type="button" onClick={() => onOpenLegRun('leg-run')}>
      open leg
    </button>
  ),
}))
vi.mock('./ProcessRunsView', () => ({
  ProcessRunList: () => null,
  RunSection: ({ onSelectRun }: { onSelectRun: (runId: string) => void }) => (
    <button type="button" onClick={() => onSelectRun('tools-plan')}>
      open tools run
    </button>
  ),
}))

import ProcessGroupRunsView from './ProcessGroupRunsView'

afterEach(() => {
  cleanup()
  seen.pipelines = []
})

const lastPipeline = () => seen.pipelines[seen.pipelines.length - 1]!

describe('ProcessGroupRunsView opening the run that builds a plan', () => {
  it("opens it in place from a group tools run's page", () => {
    render(<ProcessGroupRunsView groupId="g" onSelectGroupRun={() => {}} />)
    fireEvent.click(screen.getByText('open tools run'))
    expect(lastPipeline().runId).toBe('tools-plan')
    act(() => lastPipeline().onOpenRun!('tools-build', 'tools'))
    expect(screen.getByText('pipeline tools-build')).toBeTruthy()
  })

  it("opens it in place from a leg run's page", () => {
    render(<ProcessGroupRunsView groupId="g" selectedGroupRunId="gr" onSelectGroupRun={() => {}} />)
    fireEvent.click(screen.getByText('open leg'))
    expect(lastPipeline().runId).toBe('leg-run')
    act(() => lastPipeline().onOpenRun!('leg-build', undefined))
    expect(screen.getByText('pipeline leg-build')).toBeTruthy()
  })
})
