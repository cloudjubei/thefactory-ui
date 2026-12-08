import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CliRunTranscriptEntry } from '../api/generated'
import type { AgentTurn } from '../utils/agentDrivingTypes'
import type { ChatMessageLike } from '../utils/chatTypes'
import type { RemoteBrowserAgentActivity } from '../utils/remoteBrowserTypes'
import { useAgentDriving } from './useAgentDriving'
import { useCliRunArtifact } from './useCliRunArtifact'

vi.mock('./useCliRunArtifact', () => ({ useCliRunArtifact: vi.fn() }))

const transcripts: Record<string, CliRunTranscriptEntry[]> = {}
const USER: ChatMessageLike = { role: 'user', content: 'Check the pricing page' }
const PICK: ChatMessageLike = {
  role: 'tool',
  content: '',
  toolCall: { toolCallId: 'p', name: 'appNotePick' },
  toolResult: { type: 'success' },
}
const READING: RemoteBrowserAgentActivity = { sessionId: 'a', action: 'reading', phase: 'start' }

const cliCall = (at: number, name: string): CliRunTranscriptEntry => ({
  at,
  kind: 'tool-call',
  payload: { message: { content: [{ type: 'tool_use', id: `t${at}`, name, input: {} }] } },
})

beforeEach(() => {
  for (const key of Object.keys(transcripts)) delete transcripts[key]
  vi.mocked(useCliRunArtifact).mockReset()
  vi.mocked(useCliRunArtifact).mockImplementation(
    (runId) =>
      ({ transcript: runId ? (transcripts[runId] ?? []) : [] }) as unknown as ReturnType<
        typeof useCliRunArtifact
      >,
  )
})

function drive(
  turn: AgentTurn,
  messages: ChatMessageLike[],
  activity?: RemoteBrowserAgentActivity,
) {
  return renderHook(
    (props: { turn: AgentTurn; messages: ChatMessageLike[] }) =>
      useAgentDriving(props.turn, props.messages, activity),
    { initialProps: { turn, messages } },
  )
}

describe('useAgentDriving', () => {
  it('drives while the turn runs with a pointing call last, and stops once the turn ends', () => {
    const view = drive({ running: true }, [USER, PICK])
    expect(view.result.current).toBe(true)
    view.rerender({ turn: { running: false }, messages: [USER, PICK] })
    expect(view.result.current).toBe(false)
  })

  it('is idle while the agent waits on the person', () => {
    expect(drive({ running: true, waitingOnPerson: true }, [USER, PICK]).result.current).toBe(false)
  })

  it('drives while the agent acts on its page before any step shows', () => {
    expect(drive({ running: true }, [USER], READING).result.current).toBe(true)
  })

  it('reads a CLI turn’s steps off its run', () => {
    transcripts.run1 = [cliCall(1, 'mcp__thefactory__appNoteScroll')]
    const view = drive({ running: true, cliRunId: 'run1' }, [USER])
    expect(useCliRunArtifact).toHaveBeenLastCalledWith('run1', undefined)
    expect(view.result.current).toBe(true)

    transcripts.run1 = [...transcripts.run1, cliCall(2, 'Bash')]
    view.rerender({ turn: { running: true, cliRunId: 'run1' }, messages: [USER] })
    expect(view.result.current).toBe(false)
  })

  it('reads no run for an API turn', () => {
    drive({ running: true }, [USER, PICK])
    expect(useCliRunArtifact).toHaveBeenLastCalledWith(undefined, undefined)
  })
})
