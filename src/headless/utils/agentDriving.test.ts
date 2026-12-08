import { describe, expect, it } from 'vitest'
import type { CliRunTranscriptEntry } from '../api/generated'
import { agentDriving, isPointingToolName } from './agentDriving'
import type { ChatMessageLike } from './chatTypes'
import { cliTranscriptToMessages } from './cliRunner'
import type { RemoteBrowserAgentActivity } from './remoteBrowserTypes'

const RUNNING = { running: true }
const user = (content = 'Look at the pricing page'): ChatMessageLike => ({ role: 'user', content })
const text = (content: string): ChatMessageLike => ({ role: 'assistant', content })
const call = (
  name: string,
  over: Partial<NonNullable<ChatMessageLike['toolCall']>> = {},
  result: ChatMessageLike['toolResult'] = { type: 'success' },
): ChatMessageLike => ({
  role: 'tool',
  content: '',
  toolCall: { toolCallId: `${name}-1`, name, ...over },
  toolResult: result,
})
const READING: RemoteBrowserAgentActivity = { sessionId: 'a', action: 'reading', phase: 'start' }

const claudeCall = (at: number, id: string, name: string): CliRunTranscriptEntry => ({
  at,
  kind: 'tool-call',
  payload: { message: { content: [{ type: 'tool_use', id, name, input: {} }] } },
})
const claudeResult = (at: number, id: string): CliRunTranscriptEntry => ({
  at,
  kind: 'tool-result',
  payload: { message: { content: [{ type: 'tool_result', tool_use_id: id, content: '{}' }] } },
})
const claudeText = (at: number, value: string): CliRunTranscriptEntry => ({
  at,
  kind: 'assistant',
  payload: { message: { content: [{ type: 'text', text: value }] } },
})

describe('isPointingToolName', () => {
  it('knows every pointing tool, bare or as a CLI calls it', () => {
    expect(isPointingToolName('appNotePick')).toBe(true)
    expect(isPointingToolName('appNoteScroll')).toBe(true)
    expect(isPointingToolName('mcp__thefactory__appNoteOpenPage')).toBe(true)
    expect(isPointingToolName('thefactory-appNoteLook')).toBe(true)
  })

  it('knows no other tool', () => {
    expect(isPointingToolName('askUser')).toBe(false)
    expect(isPointingToolName('mcp__thefactory__readPaths')).toBe(false)
    expect(isPointingToolName('Bash')).toBe(false)
    expect(isPointingToolName('appNotes')).toBe(false)
  })
})

describe('agentDriving', () => {
  it('drives while its latest step is a pointing call and the turn runs', () => {
    expect(agentDriving(RUNNING, [user(), call('appNoteOpenPage'), call('appNotePick')])).toBe(true)
  })

  it('drives while a pointing call is still under way', () => {
    expect(agentDriving(RUNNING, [user(), call('appNoteMark', {}, { type: 'running' })])).toBe(true)
  })

  it('is done once the turn ends, even with a pointing call last', () => {
    expect(agentDriving({ running: false }, [user(), call('appNotePick')])).toBe(false)
  })

  it('is done once another tool is called after the pointing call', () => {
    expect(agentDriving(RUNNING, [user(), call('appNotePick'), call('readPaths')])).toBe(false)
  })

  it('is done once it asks the person after the pointing call', () => {
    expect(
      agentDriving(RUNNING, [
        user(),
        call('appNoteLook'),
        call('askUser', { awaitingDecision: true }, { type: 'pending' }),
      ]),
    ).toBe(false)
  })

  it('is done while any ask or approval waits on the person', () => {
    expect(agentDriving({ running: true, waitingOnPerson: true }, [call('appNotePick')])).toBe(
      false,
    )
  })

  it('is done while its own pointing call waits for an approval', () => {
    expect(
      agentDriving(RUNNING, [call('appNotePick', { awaitingDecision: true }, { type: 'running' })]),
    ).toBe(false)
    expect(
      agentDriving(RUNNING, [
        call('appNotePick', { approvalId: 'ask-1' }, { type: 'require_confirmation' }),
      ]),
    ).toBe(false)
  })

  it('is done once it writes to the person after the pointing call', () => {
    expect(
      agentDriving(RUNNING, [user(), call('appNotePick'), text('The button is hidden.')]),
    ).toBe(false)
  })

  it('is not driving on a reply of text only', () => {
    expect(agentDriving(RUNNING, [user(), text('Sure, one moment.')])).toBe(false)
  })

  it('is not driving before it takes any step in the turn', () => {
    expect(agentDriving(RUNNING, [call('appNotePick'), text('Done.'), user('And now?')])).toBe(
      false,
    )
    expect(agentDriving(RUNNING, [])).toBe(false)
  })

  it('looks past thinking, empty placeholders and the system prompt to the latest step', () => {
    expect(
      agentDriving(RUNNING, [
        { role: 'system', content: 'You help.' },
        user(),
        call('appNoteScroll'),
        { role: 'assistant', content: 'Where next…', thinking: 'Where next…' },
        { role: 'assistant', content: '  ' },
        { role: 'system', content: 'Note' },
      ]),
    ).toBe(true)
  })

  it('drives while the agent acts on its page, whatever the messages show yet', () => {
    expect(agentDriving(RUNNING, [user()], READING)).toBe(true)
    expect(agentDriving(RUNNING, [user()], { ...READING, phase: 'end' })).toBe(false)
    expect(agentDriving({ running: false }, [user()], READING)).toBe(false)
    expect(agentDriving({ running: true, waitingOnPerson: true }, [user()], READING)).toBe(false)
  })

  it('reads a CLI turn the way its rows show it', () => {
    const pointing = cliTranscriptToMessages([
      claudeText(1, 'Opening the page'),
      claudeCall(2, 't1', 'mcp__thefactory__appNoteOpenPage'),
      claudeResult(3, 't1'),
      claudeCall(4, 't2', 'mcp__thefactory__appNotePick'),
    ])
    expect(agentDriving(RUNNING, [user(), ...pointing])).toBe(true)

    const bash = cliTranscriptToMessages([
      claudeCall(2, 't1', 'mcp__thefactory__appNotePick'),
      claudeResult(3, 't1'),
      claudeCall(4, 't2', 'Bash'),
    ])
    expect(agentDriving(RUNNING, [user(), ...bash])).toBe(false)

    const replied = cliTranscriptToMessages([
      claudeCall(2, 't1', 'mcp__thefactory__appNoteLook'),
      claudeResult(3, 't1'),
      claudeText(4, 'The header overlaps the menu.'),
    ])
    expect(agentDriving(RUNNING, [user(), ...replied])).toBe(false)
  })

  it('reads a stored CLI reply whose calls keep their MCP names', () => {
    expect(
      agentDriving(RUNNING, [user(), call('mcp__thefactory__appNoteMark'), call('mcp__x__other')]),
    ).toBe(false)
    expect(agentDriving(RUNNING, [user(), call('mcp__thefactory__appNoteMark')])).toBe(true)
  })
})
