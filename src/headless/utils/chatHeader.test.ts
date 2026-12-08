import { describe, expect, it } from 'vitest'
import type { ChatContext, ProcessLedgerEntry, ProcessRun } from 'thefactory-tools/types'
import { emptyProcessTimeBreakdown, processRunChatContext } from 'thefactory-tools/utils'

import { chatHeaderView, chatKindOf, chatMessagesCost, chatWorkPill } from './chatHeader'
import { CHAT_KIND_VIEW, CHAT_WORK_IN_PROGRESS_LABEL } from './chatHeaderConstants'
import type { ChatHeaderInput } from './chatHeaderTypes'
import { processRunBadge } from './processView'
import { statusLabel } from './status'

function run(over: Partial<ProcessRun> = {}): ProcessRun {
  return {
    id: 'run-1',
    projectId: 'p',
    scope: { kind: 'project' as const, projectId: 'p' },
    storyId: 's7',
    title: 'Project- and group-defined agent types',
    plan: {
      definitionId: 'd',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story delivery',
      steps: [
        { id: 'impl', name: 'Implement', kind: 'agent', agentType: 'developer' },
        { id: 'signoff', name: 'Sign-off', kind: 'gate' },
      ],
      loops: [],
      frozenAt: 0,
    },
    status: 'running',
    cursor: { stepId: 'impl' } as ProcessRun['cursor'],
    loopCounts: {},
    ledger: [
      {
        id: 'e1',
        stepId: 'impl',
        iteration: 1,
        status: 'running',
        startedAt: 0,
      } as ProcessLedgerEntry,
    ],
    startedAt: 0,
    updatedAt: 0,
    ...over,
  }
}

const runChat: ChatContext = processRunChatContext({
  id: 'run-1',
  scope: { kind: 'project', projectId: 'p' },
})
const index = (id: string) => (id === 's7' ? 7 : undefined)
const featureIndex = (_s: string, f: string) => (f === 'f2' ? 2 : undefined)

const feature = (
  id: string,
  status: 'pending' | 'in_progress' | 'reviewable' | 'done',
  acceptance?: string,
) => ({
  id,
  title: `Feature ${id}`,
  status,
  ...(acceptance !== undefined ? { acceptance } : {}),
})

function input(over: Partial<ChatHeaderInput>): ChatHeaderInput {
  return { context: { type: 'PROJECT', projectId: 'p' }, now: 0, ...over }
}

describe('chatKindOf', () => {
  it('reads every context type as its kind', () => {
    const cases: Array<[ChatContext, string]> = [
      [{ type: 'PROJECT', projectId: 'p' }, 'project'],
      [{ type: 'PROJECT_TOPIC', projectId: 'p', topicId: 'ideas' }, 'topic'],
      [runChat, 'run'],
      [{ type: 'STORY', projectId: 'p', storyId: 's' }, 'story'],
      [{ type: 'FEATURE', projectId: 'p', storyId: 's', featureId: 'f' }, 'feature'],
      [{ type: 'AGENT_RUN_STORY', projectId: 'p', storyId: 's', agentRunId: 'a' }, 'run'],
      [
        {
          type: 'AGENT_RUN_FEATURE',
          projectId: 'p',
          storyId: 's',
          featureId: 'f',
          agentRunId: 'a',
        },
        'run',
      ],
      [{ type: 'FEATURE_REQUEST', projectId: 'p', featureRequestId: 'r' }, 'request'],
      [{ type: 'GROUP', groupId: 'g' }, 'group'],
      [{ type: 'GROUP_TOPIC', groupId: 'g', topicId: 't' }, 'group'],
      [{ type: 'GROUP_STORY', groupId: 'g', groupStoryId: 'gs' }, 'group'],
      [{ type: 'GENERAL', timestamp: 't' }, 'assistant'],
    ]
    for (const [context, kind] of cases) expect(chatKindOf(context), context.type).toBe(kind)
  })
})

describe('chatMessagesCost', () => {
  it('sums every message that measured usage and skips the rest', () => {
    const cost = chatMessagesCost([
      { usage: { cost: 1.25, promptTokens: 10, completionTokens: 5 }, model: 'm' },
      {},
      { usage: { cost: 0.5, promptTokens: 4, completionTokens: 2 }, model: 'm' },
    ])
    expect(cost?.costUsd).toBeCloseTo(1.75)
  })

  it('is undefined when nothing was measured', () => {
    expect(chatMessagesCost([])).toBeUndefined()
    expect(chatMessagesCost([{}, {}])).toBeUndefined()
  })

  it('does not keep one message’s source or CLI name on the header sum', () => {
    const cost = chatMessagesCost([
      {
        model: 'cli-agent/claude-code/claude-sonnet-5',
        usage: {
          promptTokens: 10,
          completionTokens: 2,
          cost: 0,
          billing: 'subscription',
          source: 'cli',
          cliTool: 'claude-code',
        },
      },
    ])
    expect(cost?.costUsd).toBe(0)
    expect(cost).not.toHaveProperty('source')
    expect(cost).not.toHaveProperty('cliTool')
  })
})

describe('chatHeaderView — a process run chat', () => {
  it('titles the chat by the run, pills its badge and lists its steps', () => {
    const r = run()
    const view = chatHeaderView(input({ context: runChat, run: r, storyDisplayIndex: index }))
    expect(view.kind).toBe('run')
    expect(view.kindLabel).toBe(CHAT_KIND_VIEW.run.label)
    expect(view.title).toBe('Project- and group-defined agent types')
    expect(view.pill).toEqual(processRunBadge(r, 0))
    expect(view.context).toBe('Story #7 · Implement')
    expect(view.strip?.label).toBe('Steps')
    expect(view.strip?.entries.map((e) => [e.label, e.phase])).toEqual([
      ['Implement', 'current'],
      ['Sign-off', 'upcoming'],
    ])
  })

  it('draws the step a run is stopped at as going on while its agent manager has the stop', () => {
    const turn = { runId: 'run-1', parkedAt: 0, signature: 's', startedAt: 50, chatContextId: 'c' }
    const stopped = (over: Partial<ProcessRun>) =>
      run({
        status: 'parked',
        park: { reason: 'step-failed', stepId: 'impl', message: 'Implement failed.', parkedAt: 0 },
        ledger: [
          {
            id: 'e1',
            stepId: 'impl',
            iteration: 1,
            status: 'done',
            outcome: 'failed',
            startedAt: 0,
          },
        ],
        ...over,
      })
    const managed = chatHeaderView(
      input({ context: runChat, run: stopped({ manager: { turn } }), now: 60 }),
    )
    expect(managed.pill).toEqual({ label: 'Manager on it', tone: 'running' })
    expect(managed.strip?.entries[0]).toMatchObject({ phase: 'current', tone: 'running' })
    const theirs = chatHeaderView(input({ context: runChat, run: stopped({}), now: 60 }))
    expect(theirs.pill?.tone).toBe('on_hold')
    expect(theirs.strip?.entries[0]).toMatchObject({ phase: 'current', tone: 'on_hold' })
  })

  it('shows the run’s working time and spend, not the chat’s messages', () => {
    const r = run({
      totals: {
        workMs: 5 * 60_000,
        time: emptyProcessTimeBreakdown(),
        ticking: true,
        at: 1_000,
        steps: {},
        costUsd: 4.75,
      },
      budget: { spendUsdCap: 100 },
    })
    const view = chatHeaderView(
      input({ context: runChat, run: r, now: 61_000, messagesCost: { costUsd: 9 } }),
    )
    expect(view.duration?.label).toBe('6m 00s')
    expect(view.cost?.label).toBe('$4.75 of $100.00')
    expect(view.cost?.cost).toBe(r.totals)
  })

  it('names the agent manager’s share in the run’s time details', () => {
    const r = run({
      totals: {
        workMs: 5 * 60_000,
        time: emptyProcessTimeBreakdown(),
        ticking: false,
        at: 1_000,
        steps: {},
        costUsd: 1.5,
        manager: { turns: 1, workMs: 60_000, time: emptyProcessTimeBreakdown(), costUsd: 0.25 },
      },
    })
    const view = chatHeaderView(input({ context: runChat, run: r, now: 1_000 }))
    expect(view.duration?.details?.manager).toEqual({
      label: 'Agent manager',
      value: '$0.25 · 1m 00s',
    })
  })

  it('falls back to the stored title and the project before the run is read', () => {
    const view = chatHeaderView(
      input({ context: runChat, chatTitle: 'Run: agent types', projectName: 'Tools' }),
    )
    expect(view.title).toBe('Run: agent types')
    expect(view.context).toBe('Tools')
    expect(view.pill).toBeUndefined()
    expect(view.strip).toBeUndefined()
    expect(view.duration).toBeUndefined()
  })

  it('shows no cost when the run has measured none, whatever the chat’s messages cost', () => {
    const view = chatHeaderView(
      input({ context: runChat, run: run(), messagesCost: { costUsd: 2 } }),
    )
    expect(view.cost).toBeUndefined()
  })

  it('names the process when the run has no story', () => {
    const view = chatHeaderView(input({ context: runChat, run: run({ storyId: undefined }) }))
    expect(view.context).toBe('Story delivery · Implement')
  })
})

describe('chatHeaderView — an agent run chat', () => {
  it('reads as an agent run with its story, costed by its messages', () => {
    const view = chatHeaderView(
      input({
        context: { type: 'AGENT_RUN_STORY', projectId: 'p', storyId: 's7', agentRunId: 'a' },
        storyDisplayIndex: index,
        messagesCost: { costUsd: 0.4 },
      }),
    )
    expect(view.kind).toBe('run')
    expect(view.kindLabel).toBe('Agent run')
    expect(view.title).toBe('Agent Run · Story #7')
    expect(view.context).toBe('Story #7')
    expect(view.cost?.label).toBe('$0.40')
    expect(view.duration).toBeUndefined()
  })
})

describe('chatHeaderView — an agent run chat given a process run', () => {
  it('still reads the agent run, never the process run', () => {
    const view = chatHeaderView(
      input({
        context: { type: 'AGENT_RUN_STORY', projectId: 'p', storyId: 's7', agentRunId: 'a' },
        run: run({
          totals: {
            workMs: 60_000,
            time: emptyProcessTimeBreakdown(),
            ticking: false,
            at: 0,
            steps: {},
            costUsd: 3,
          },
        }),
        messagesCost: { costUsd: 0.4 },
      }),
    )
    expect(view.duration).toBeUndefined()
    expect(view.cost?.label).toBe('$0.40')
  })
})

describe('chatWorkPill', () => {
  it('never says Working for a started story or feature: only a live turn does', () => {
    expect(chatWorkPill('in_progress')).toEqual({
      label: CHAT_WORK_IN_PROGRESS_LABEL,
      tone: 'working',
    })
    expect(CHAT_WORK_IN_PROGRESS_LABEL).toBe('In progress')
    expect(chatWorkPill('in_progress').label).not.toBe(statusLabel('in_progress'))
  })

  it.each(['pending', 'reviewable', 'done', 'blocked', 'deferred'] as const)(
    'keeps the shared label and tone for %s',
    (status) => {
      expect(chatWorkPill(status).label).toBe(statusLabel(status))
      expect(chatWorkPill(status).label).not.toBe(CHAT_WORK_IN_PROGRESS_LABEL)
    },
  )
})

describe('chatHeaderView — a story chat', () => {
  it('titles it by reference and title, pills its status and lists its features', () => {
    const story = {
      id: 's7',
      title: 'Agent-to-agent chat messaging',
      status: 'in_progress' as const,
      features: [feature('f1', 'done'), feature('f2', 'in_progress'), feature('f3', 'pending')],
    }
    const view = chatHeaderView(
      input({
        context: { type: 'STORY', projectId: 'p', storyId: 's7' },
        story,
        storyDisplayIndex: index,
        featureDisplayIndex: featureIndex,
      }),
    )
    expect(view.title).toBe('Story #7 · Agent-to-agent chat messaging')
    expect(view.pill).toEqual({ label: 'In progress', tone: 'working' })
    expect(view.context).toBe('1 of 3 features done')
    expect(view.strip?.label).toBe('Features')
    expect(view.strip?.entries.map((e) => e.label)).toEqual([
      '#7.f1 Feature f1',
      '#7.2 Feature f2',
      '#7.f3 Feature f3',
    ])
  })

  it('says “feature” for a story of one and shows the project for a story of none', () => {
    const base = {
      context: { type: 'STORY', projectId: 'p', storyId: 's7' } as ChatContext,
      projectName: 'Tools',
    }
    const one = { id: 's7', title: 'T', status: 'done' as const, features: [feature('f1', 'done')] }
    expect(chatHeaderView(input({ ...base, story: one })).context).toBe('1 of 1 feature done')
    const none = { ...one, features: [] }
    const view = chatHeaderView(input({ ...base, story: none }))
    expect(view.context).toBe('Tools')
    expect(view.strip).toBeUndefined()
  })

  it('keeps the plain title while the story is not read', () => {
    const view = chatHeaderView(
      input({
        context: { type: 'STORY', projectId: 'p', storyId: 's7' },
        storyDisplayIndex: index,
      }),
    )
    expect(view.title).toBe('Story #7')
    expect(view.pill).toBeUndefined()
  })
})

describe('chatHeaderView — a feature chat', () => {
  const context: ChatContext = { type: 'FEATURE', projectId: 'p', storyId: 's7', featureId: 'f2' }

  it('lists the feature’s done-when criteria under its story', () => {
    const view = chatHeaderView(
      input({
        context,
        feature: feature('f2', 'in_progress', '- Card shows sender\n- Deny keeps it unsent'),
        story: { id: 's7', title: 'Messaging', status: 'in_progress', features: [] },
        storyDisplayIndex: index,
        featureDisplayIndex: featureIndex,
      }),
    )
    expect(view.title).toBe('Feature #7.2 · Feature f2')
    expect(view.pill).toEqual({ label: 'In progress', tone: 'working' })
    expect(view.context).toBe('Story #7 · Messaging')
    expect(view.strip).toMatchObject({ label: 'Done when' })
    expect(view.strip?.entries.map((e) => e.label)).toEqual([
      'Card shows sender',
      'Deny keeps it unsent',
    ])
  })

  it('has no strip when the feature states no criteria', () => {
    const view = chatHeaderView(input({ context, feature: feature('f2', 'pending') }))
    expect(view.strip).toBeUndefined()
    expect(view.context).toBe('Story #s7')
  })
})

describe('chatHeaderView — the other chats', () => {
  it('reads a project chat by its project', () => {
    const view = chatHeaderView(input({ projectName: 'TheFactory Tools' }))
    expect(view).toMatchObject({
      kind: 'project',
      title: 'TheFactory Tools Chat',
      context: 'TheFactory Tools',
    })
    expect(view.cost).toBeUndefined()
  })

  it('costs a chat by its messages', () => {
    const view = chatHeaderView(input({ messagesCost: { costUsd: 2.31 } }))
    expect(view.cost).toMatchObject({ label: '$2.31', cost: { costUsd: 2.31 } })
  })

  it('reads a group chat by how many projects it holds', () => {
    const many = chatHeaderView(
      input({
        context: { type: 'GROUP', groupId: 'g' },
        groupName: 'TheFactory',
        groupProjectCount: 9,
      }),
    )
    expect(many).toMatchObject({
      kind: 'group',
      title: 'TheFactory Chat',
      context: 'Group · 9 projects',
    })
    const one = chatHeaderView(
      input({ context: { type: 'GROUP', groupId: 'g' }, groupProjectCount: 1 }),
    )
    expect(one.context).toBe('Group · 1 project')
    const unknown = chatHeaderView(input({ context: { type: 'GROUP', groupId: 'g' } }))
    expect(unknown.context).toBe('Group chat')
  })

  it('reads a group topic under its group', () => {
    const view = chatHeaderView(
      input({
        context: { type: 'GROUP_TOPIC', groupId: 'g', topicId: 't' },
        chatTitle: 'Release train',
        groupName: 'TheFactory',
      }),
    )
    expect(view).toMatchObject({ title: 'Release train', context: 'TheFactory' })
  })

  it('reads a group story’s chat by the group story’s name, under its group', () => {
    const view = chatHeaderView(
      input({
        context: { type: 'GROUP_STORY', groupId: 'g', groupStoryId: 'gs' },
        chatTitle: 'Chat on group stories',
        groupName: 'TheFactory',
      }),
    )
    expect(view).toMatchObject({ title: 'Chat on group stories', context: 'TheFactory' })
  })

  it('reads an incoming request by its stored title', () => {
    const context: ChatContext = { type: 'FEATURE_REQUEST', projectId: 'p', featureRequestId: 'r' }
    expect(chatHeaderView(input({ context, chatTitle: 'Shared approval card' })).title).toBe(
      'Shared approval card',
    )
    expect(chatHeaderView(input({ context })).title).toBe('Incoming request')
  })

  it('reads the assistant as across everything', () => {
    const view = chatHeaderView(input({ context: { type: 'GENERAL', timestamp: 't' } }))
    expect(view).toMatchObject({ kind: 'assistant', context: 'Across everything' })
  })

  it('marks an Assistant conversation archived from the list', () => {
    const context: ChatContext = { type: 'GENERAL', timestamp: 't' }
    expect(chatHeaderView(input({ context, listHidden: true })).pill).toEqual({
      label: 'Archived',
      tone: 'empty',
    })
    expect(chatHeaderView(input({ context })).pill).toBeUndefined()
  })

  it('gives no archived pill to other chats, whose list carries that', () => {
    const context: ChatContext = { type: 'PROJECT_TOPIC', projectId: 'p', topicId: 't' }
    expect(chatHeaderView(input({ context, listHidden: true })).pill).toBeUndefined()
  })
})

describe('chatHeaderView — context fill', () => {
  const context: ChatContext = { type: 'PROJECT', projectId: 'p' }

  it('leaves the chip out until there is a fill to say', () => {
    expect(chatHeaderView({ context, now: 0 }).contextFill).toBeUndefined()
  })

  it('carries the chip on whatever the chat is about', () => {
    const contextFill = { label: '42%', percent: 42, level: 'roomy', tokens: '84k tokens' } as const
    expect(chatHeaderView({ context, now: 0, contextFill }).contextFill).toBe(contextFill)
  })
})

describe('chatHeaderView for a tools story', () => {
  const tools = { name: 'Acme web Tools', ref: '5' }
  const story = { id: 's', title: 'Seed demo data', status: 'in_progress' as const, features: [] }

  it('titles the chat by the tools and the story number in them', () => {
    const context: ChatContext = { type: 'STORY', projectId: 'acme-web-tools', storyId: 's' }
    expect(chatHeaderView({ context, now: 0, story, tools }).title).toBe(
      'Acme web Tools #5 · Seed demo data',
    )
  })

  it('names an agent run of it the same way before the story is read', () => {
    const context: ChatContext = {
      type: 'AGENT_RUN_STORY',
      projectId: 'acme-web-tools',
      storyId: 's',
      agentRunId: 'a',
    }
    expect(chatHeaderView({ context, now: 0, tools: { ...tools, ref: '?' } }).title).toBe(
      'Agent Run · Acme web Tools #?',
    )
  })
})
