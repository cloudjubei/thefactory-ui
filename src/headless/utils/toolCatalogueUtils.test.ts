import { describe, expect, it } from 'vitest'
import type { ChatMessageLike } from './chatTypes'
import {
  displayToolCallOf,
  displayToolMessageOf,
  displayToolMessagesOf,
  findToolsRowView,
} from './toolCatalogueUtils'

describe('displayToolCallOf', () => {
  it('shows a direct call as it was made', () => {
    expect(displayToolCallOf({ name: 'readPaths', arguments: { paths: ['a.ts'] } })).toEqual({
      name: 'readPaths',
      arguments: { paths: ['a.ts'] },
      viaCatalogue: false,
    })
  })

  it('shows a catalogue call as the tool it called, with that tool arguments', () => {
    expect(
      displayToolCallOf({
        name: 'useTool',
        arguments: { name: 'writeFile', arguments: { path: 'a.ts', content: 'x' } },
      }),
    ).toEqual({ name: 'writeFile', arguments: { path: 'a.ts', content: 'x' }, viaCatalogue: true })
  })

  it('knows the catalogue tool by its MCP and server-namespaced names', () => {
    const inner = { name: 'grepFiles', arguments: { pattern: 'x' } }
    expect(displayToolCallOf({ name: 'mcp__thefactory__useTool', arguments: inner }).name).toBe(
      'grepFiles',
    )
    expect(displayToolCallOf({ name: 'thefactory-useTool', arguments: inner }).name).toBe(
      'grepFiles',
    )
  })

  it('names the inner tool bare when the model passed its MCP name', () => {
    expect(
      displayToolCallOf({
        name: 'useTool',
        arguments: { name: 'mcp__thefactory__addStory', arguments: {} },
      }).name,
    ).toBe('addStory')
  })

  it('reads arguments a transport handed over as JSON text', () => {
    expect(
      displayToolCallOf({
        name: 'useTool',
        arguments: JSON.stringify({ name: 'addStory', arguments: '{"title":"T"}' }),
      }),
    ).toEqual({ name: 'addStory', arguments: { title: 'T' }, viaCatalogue: true })
  })

  it('keeps inner arguments that are text but not JSON as they are', () => {
    expect(
      displayToolCallOf({ name: 'useTool', arguments: { name: 'bash', arguments: 'ls -la' } })
        .arguments,
    ).toBe('ls -la')
  })

  it('gives a call made with no arguments an empty set, like a direct call', () => {
    expect(displayToolCallOf({ name: 'useTool', arguments: { name: 'listStories' } })).toEqual({
      name: 'listStories',
      arguments: {},
      viaCatalogue: true,
    })
  })

  it('shows the catalogue call itself while it does not name a tool yet', () => {
    expect(displayToolCallOf({ name: 'useTool', arguments: { name: '  ' } })).toEqual({
      name: 'useTool',
      arguments: { name: '  ' },
      viaCatalogue: false,
    })
    expect(displayToolCallOf({ name: 'useTool' })).toEqual({
      name: 'useTool',
      arguments: undefined,
      viaCatalogue: false,
    })
    expect(displayToolCallOf({ name: 'useTool', arguments: '{"name":' })).toEqual({
      name: 'useTool',
      arguments: '{"name":',
      viaCatalogue: false,
    })
    expect(displayToolCallOf({ name: 'useTool', arguments: ['writeFile'] }).viaCatalogue).toBe(
      false,
    )
  })
})

describe('displayToolMessageOf', () => {
  it('leaves a message with no catalogue call as the same message', () => {
    const plain: ChatMessageLike = { role: 'assistant', content: 'hi' }
    const direct: ChatMessageLike = {
      role: 'tool',
      content: '',
      toolCall: { toolCallId: 't1', name: 'readPaths', arguments: {} },
    }
    expect(displayToolMessageOf(plain)).toBe(plain)
    expect(displayToolMessageOf(direct)).toBe(direct)
  })

  it('shows a catalogue call message as its inner call, keeping everything else', () => {
    const message: ChatMessageLike = {
      role: 'tool',
      content: '',
      toolCall: {
        toolCallId: 't1',
        name: 'useTool',
        arguments: { name: 'deleteStory', arguments: { storyId: 's1' } },
        approvalId: 'a1',
        origin: 'internal',
      },
      toolResult: { type: 'require_confirmation' },
    }
    expect(displayToolMessageOf(message)).toEqual({
      role: 'tool',
      content: '',
      toolCall: {
        toolCallId: 't1',
        name: 'deleteStory',
        arguments: { storyId: 's1' },
        approvalId: 'a1',
        origin: 'internal',
      },
      toolResult: { type: 'require_confirmation' },
    })
  })

  it('unwraps the calls a subagent made', () => {
    const inner: ChatMessageLike = {
      role: 'tool',
      content: '',
      toolCall: { toolCallId: 's1', name: 'useTool', arguments: { name: 'addFeature' } },
    }
    const message: ChatMessageLike = {
      role: 'tool',
      content: '',
      toolCall: { toolCallId: 't1', name: 'Task', arguments: {} },
      subagentMessages: [inner],
    }
    const shown = displayToolMessageOf(message)
    expect(shown).not.toBe(message)
    expect(shown.toolCall).toBe(message.toolCall)
    expect(shown.subagentMessages?.[0]?.toolCall?.name).toBe('addFeature')
  })

  it('keeps a message whose subagent made no catalogue call as the same message', () => {
    const message: ChatMessageLike = {
      role: 'tool',
      content: '',
      toolCall: { toolCallId: 't1', name: 'Task', arguments: {} },
      subagentMessages: [{ role: 'assistant', content: 'done' }],
    }
    expect(displayToolMessageOf(message)).toBe(message)
  })
})

describe('displayToolMessagesOf', () => {
  it('keeps the same list when no message holds a catalogue call', () => {
    const messages: ChatMessageLike[] = [{ role: 'user', content: 'go' }]
    expect(displayToolMessagesOf(messages)).toBe(messages)
  })

  it('gives a new list with each catalogue call unwrapped', () => {
    const user: ChatMessageLike = { role: 'user', content: 'go' }
    const messages: ChatMessageLike[] = [
      user,
      {
        role: 'tool',
        content: '',
        toolCall: { toolCallId: 't1', name: 'useTool', arguments: { name: 'addStory' } },
      },
    ]
    const shown = displayToolMessagesOf(messages)
    expect(shown).not.toBe(messages)
    expect(shown[0]).toBe(user)
    expect(shown[1]?.toolCall?.name).toBe('addStory')
  })
})

describe('findToolsRowView', () => {
  const call = (args: unknown) => ({ name: 'findTools', arguments: args })
  const found = [
    { name: 'deleteStory', description: 'd', parameters: {} },
    { name: 'archiveStory', description: 'a', parameters: {} },
  ]

  it('is nothing for any other tool', () => {
    expect(findToolsRowView({ name: 'readPaths', arguments: {} }, [], 'success')).toBeUndefined()
  })

  it('reads the query while the lookup runs, naming nothing yet', () => {
    expect(findToolsRowView(call({ query: 'delete story' }), undefined, 'running')).toEqual({
      label: 'Looked up tools',
      query: 'delete story',
    })
  })

  it('names the tools a finished lookup returned', () => {
    expect(findToolsRowView(call({ query: 'story' }), found, 'success')).toEqual({
      label: 'Looked up tools',
      query: 'story',
      names: ['deleteStory', 'archiveStory'],
      foundLine: 'deleteStory, archiveStory',
    })
  })

  it('reads the tools from a result that wraps them, or JSON text, or MCP text blocks', () => {
    const names = ['deleteStory', 'archiveStory']
    expect(findToolsRowView(call({ query: 'q' }), { tools: found }, 'success')?.names).toEqual(
      names,
    )
    expect(findToolsRowView(call({ query: 'q' }), JSON.stringify(found), 'success')?.names).toEqual(
      names,
    )
    expect(
      findToolsRowView(
        call({ query: 'q' }),
        [{ type: 'text', text: JSON.stringify({ tools: found }) }],
        'success',
      )?.names,
    ).toEqual(names)
  })

  it('says so when the lookup found nothing', () => {
    expect(findToolsRowView(call({ query: 'zzz' }), [], 'success')).toEqual({
      label: 'Looked up tools',
      query: 'zzz',
      names: [],
      foundLine: 'No tools found',
    })
    expect(findToolsRowView(call({ query: 'zzz' }), 'not json', 'success')?.names).toEqual([])
    expect(findToolsRowView(call({ query: 'zzz' }), { other: 1 }, 'success')?.names).toEqual([])
  })

  it('skips returned entries that name no tool', () => {
    expect(
      findToolsRowView(
        call({ query: 'q' }),
        [{ name: 'addStory' }, { description: 'x' }, 3],
        'success',
      )?.names,
    ).toEqual(['addStory'])
  })

  it('names nothing for a lookup that failed', () => {
    expect(findToolsRowView(call({ query: 'q' }), 'boom', 'errored')).toEqual({
      label: 'Looked up tools',
      query: 'q',
    })
  })

  it('reads a lookup by its MCP name, with its arguments as JSON text, or with no query', () => {
    expect(
      findToolsRowView(
        { name: 'mcp__thefactory__findTools', arguments: '{"query":"git"}' },
        undefined,
        'running',
      ),
    ).toEqual({ label: 'Looked up tools', query: 'git' })
    expect(findToolsRowView(call({ query: '  ' }), undefined, undefined)).toEqual({
      label: 'Looked up tools',
    })
    expect(findToolsRowView(call(undefined), undefined, undefined)).toEqual({
      label: 'Looked up tools',
    })
  })
})
