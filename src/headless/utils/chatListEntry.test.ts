import { describe, expect, it } from 'vitest'
import {
  byLastActivity,
  chatHoldsSentMessage,
  chatLastActivityAt,
  chatLastNeedsYouAt,
  chatMessageCount,
  chatMessageTimes,
  chatNeedsYouTimesOf,
  isChatLoaded,
  openChatRead,
  type ChatListEntry,
  type ChatSummaryLike,
  withSentMessages,
  withSummary,
} from './chatListEntry'

const ctx = { type: 'PROJECT' as const, projectId: 'p' }
const loaded = (n: number, updatedAt = 'u1'): ChatListEntry => ({
  context: ctx,
  updatedAt,
  messages: Array.from({ length: n }, (_, i) => ({
    role: 'user' as const,
    content: `m${i}`,
    startedAt: `s${i}`,
    ...(i === 0 ? { completedAt: 'c0' } : {}),
  })),
})
const summary = (n: number, updatedAt = 'u1'): ChatSummaryLike => ({
  context: ctx,
  updatedAt,
  title: 'T',
  messageCount: n,
  messageTimes: Array.from({ length: n }, (_, i) => `t${i}`),
  needsYouTimes: [],
  interruptedToolCalls: 0,
})

describe('chat list entries', () => {
  it('counts a loaded chat by its messages, a summary by its count', () => {
    expect(chatMessageCount(loaded(3))).toBe(3)
    expect(chatMessageCount(summary(5))).toBe(5)
    expect(chatMessageCount({})).toBe(0)
  })

  it('times a loaded chat’s messages as finished-else-begun, a summary by its times', () => {
    expect(chatMessageTimes(loaded(2))).toEqual(['c0', 's1'])
    expect(chatMessageTimes(summary(2))).toEqual(['t0', 't1'])
  })

  it('tells a loaded chat from a summary', () => {
    expect(isChatLoaded(loaded(0))).toBe(true)
    expect(isChatLoaded(summary(0))).toBe(false)
  })
})

describe('withSummary', () => {
  it('is the summary for a chat not loaded', () => {
    expect(withSummary(undefined, summary(2))).toEqual(summary(2))
    expect(withSummary(summary(1), summary(2))).toEqual(summary(2))
  })

  it('keeps the messages of a loaded chat the summary says has not changed', () => {
    const next = withSummary(loaded(2), summary(2))
    expect(next.messages).toHaveLength(2)
    expect(next.title).toBe('T')
  })

  it('drops the messages of a loaded chat that has since changed, so it is read again', () => {
    expect(isChatLoaded(withSummary(loaded(2), summary(3)))).toBe(false)
    expect(isChatLoaded(withSummary(loaded(2, 'u1'), summary(2, 'u2')))).toBe(false)
  })
})

describe('withSentMessages — messages sent from here, shown until the stored chat holds them', () => {
  const sent = { role: 'user' as const, content: 'new', startedAt: 's9' }

  it('appends a sent message to a loaded chat', () => {
    const next = withSentMessages(loaded(1), [sent])
    expect(next.messages?.map((m) => m.content)).toEqual(['m0', 'new'])
  })

  it('appends each, in the order they were sent', () => {
    const later = { ...sent, content: 'newer', startedAt: 's10' }
    expect(withSentMessages(loaded(0), [sent, later]).messages).toEqual([sent, later])
  })

  it('does not append one the stored chat holds', () => {
    const stored = loaded(2)
    expect(withSentMessages(stored, [{ role: 'user', content: 'm1', startedAt: 's1' }])).toBe(
      stored,
    )
  })

  it('does not append one it already shows', () => {
    const shown = withSentMessages(loaded(1), [sent])
    expect(withSentMessages(shown, [sent])).toBe(shown)
  })

  it('leaves a summary alone — one message is not the chat', () => {
    const entry = summary(4)
    expect(withSentMessages(entry, [sent])).toBe(entry)
  })

  it('leaves a chat alone when nothing was sent', () => {
    const entry = loaded(1)
    expect(withSentMessages(entry, [])).toBe(entry)
  })
})

describe('chatHoldsSentMessage — a refused send the server kept', () => {
  const sent = { role: 'user' as const, content: 'm1', startedAt: 's1' }

  it('holds the message stored with the same words at the same moment', () => {
    expect(chatHoldsSentMessage(loaded(2), sent)).toBe(true)
  })

  it('does not hold the same words sent at another moment', () => {
    expect(chatHoldsSentMessage(loaded(2), { ...sent, startedAt: 's9' })).toBe(false)
  })

  it('does not hold other words sent at that moment', () => {
    expect(chatHoldsSentMessage(loaded(2), { ...sent, content: 'other' })).toBe(false)
  })

  it('does not hold a message another role wrote at that moment', () => {
    expect(chatHoldsSentMessage(loaded(2), { ...sent, role: 'system' as const })).toBe(false)
  })

  it('holds nothing of a chat read without its messages', () => {
    expect(chatHoldsSentMessage(withSummary(undefined, summary(2)), sent)).toBe(false)
  })
})

describe('chatLastActivityAt', () => {
  it('is the newest message, even when the chat was marked updated earlier', () => {
    // Observed: a chat whose reply landed last listed below one updated a
    // minute before it.
    expect(
      chatLastActivityAt({
        updatedAt: '2026-10-06T20:09:33.704Z',
        messageTimes: ['2026-10-06T20:00:00.000Z', '2026-10-06T20:10:56.441Z'],
      }),
    ).toBe('2026-10-06T20:10:56.441Z')
  })

  it('is the newest message, not a later edit that added none', () => {
    expect(
      chatLastActivityAt({
        updatedAt: '2026-10-05T23:51:01.563Z',
        messages: [{ completedAt: '2026-10-05T08:12:51.953Z' }],
      }),
    ).toBe('2026-10-05T08:12:51.953Z')
  })

  it('falls back to when the chat was updated, then created, while it has no timed message', () => {
    expect(chatLastActivityAt({ updatedAt: 'u', createdAt: 'c', messageTimes: [null] })).toBe('u')
    expect(chatLastActivityAt({ createdAt: 'c' })).toBe('c')
  })
})

describe('byLastActivity', () => {
  it('lists the chat with the newest message first, to the millisecond', () => {
    const older = { messageTimes: ['2026-10-06T20:10:56.400Z'] }
    const newer = { messageTimes: ['2026-10-06T20:10:56.441Z'] }
    expect([older, newer].sort(byLastActivity)).toEqual([newer, older])
  })
})

describe('chatMessageTimes — a loaded chat the run’s manager worked in', () => {
  it('times only what is for the person, as the summary does', () => {
    const entry: ChatListEntry = {
      context: ctx,
      updatedAt: 'u1',
      messages: [
        { role: 'user', content: 'fix it', startedAt: 'a' },
        { role: 'user', content: 'triage', handoffFrom: 'manager', startedAt: 'b' },
        { role: 'assistant', content: 'retried', answersHandoffFrom: 'manager', completedAt: 'c' },
        { role: 'user', content: 'not signed off', handoffFrom: 'verifier', startedAt: 'd' },
        { role: 'user', content: 'from another chat', handoffFrom: 'project p2', startedAt: 'e' },
        { role: 'assistant', content: 'The run needs you', completedAt: 'f' },
      ] as unknown as ChatListEntry['messages'],
    }
    expect(chatMessageTimes(entry)).toEqual(['a', 'e', 'f'])
  })
})

describe('chatNeedsYouTimesOf', () => {
  it('times what needs the person in a loaded chat, as the summary does', () => {
    const entry: ChatListEntry = {
      context: ctx,
      updatedAt: 'u1',
      messages: [
        { role: 'assistant', content: 'done', completedAt: 'a' },
        {
          role: 'assistant',
          content: 'needs you',
          managerCard: { kind: 'escalation', escalation: { why: 'scope' } },
          completedAt: 'b',
        },
      ] as unknown as ChatListEntry['messages'],
    }
    expect(chatNeedsYouTimesOf(entry)).toEqual(['b'])
  })

  it('leaves out a loaded chat’s card the host closed once its run moved on', () => {
    const entry: ChatListEntry = {
      context: ctx,
      updatedAt: 'u1',
      messages: [
        {
          role: 'assistant',
          content: 'needs you',
          managerCard: { kind: 'escalation', escalation: { why: 'scope' } },
          needsYouClosedAt: 'c',
          completedAt: 'b',
        },
      ] as unknown as ChatListEntry['messages'],
    }
    expect(chatNeedsYouTimesOf(entry)).toEqual([])
  })

  it('reads a summary’s own times, and nothing from one that has none', () => {
    expect(chatNeedsYouTimesOf({ ...summary(1), needsYouTimes: ['t0'] })).toEqual(['t0'])
    expect(chatNeedsYouTimesOf({})).toEqual([])
  })
})

describe('openChatRead — what an open chat reads', () => {
  const summary = { context: { type: 'PROJECT', projectId: 'p1' } } as ChatListEntry
  const loaded = { ...summary, messages: [] } as ChatListEntry

  it('reads the messages of a chat the list holds as a summary', () => {
    expect(openChatRead(summary, true)).toBe('messages')
    expect(openChatRead(summary, false)).toBe('messages')
  })

  it('reads nothing for a chat already loaded', () => {
    expect(openChatRead(loaded, true)).toBeNull()
    expect(openChatRead(loaded, false)).toBeNull()
  })

  it('looks the chat up on its own while the list is still on its way', () => {
    expect(openChatRead(null, false)).toBe('summary')
  })

  it('reads nothing for a chat the whole list does not have — it does not exist yet', () => {
    expect(openChatRead(null, true)).toBeNull()
  })
})

describe('chatLastNeedsYouAt', () => {
  const routine = ['2026-10-12T10:00:00Z', '2026-10-12T10:05:00Z']

  it('is the newest message that needs the person, whatever else was written after', () => {
    expect(
      chatLastNeedsYouAt({
        messageTimes: [...routine, '2026-10-12T12:00:00Z'],
        needsYouTimes: ['2026-10-12T09:00:00Z', '2026-10-12T11:00:00Z', null],
        createdAt: '2026-10-12T08:00:00Z',
        updatedAt: '2026-10-12T12:00:00Z',
      }),
    ).toBe('2026-10-12T11:00:00Z')
  })

  it('is when the chat began while nothing in it needed the person — never its last write', () => {
    expect(
      chatLastNeedsYouAt({
        messageTimes: routine,
        needsYouTimes: [],
        createdAt: '2026-10-12T08:00:00Z',
        updatedAt: '2026-10-12T10:05:00Z',
      }),
    ).toBe('2026-10-12T08:00:00Z')
  })

  it('is nothing for a chat with neither', () => {
    expect(chatLastNeedsYouAt({ messageTimes: routine, updatedAt: 'u' })).toBeUndefined()
  })

  it('reads a loaded chat’s own messages', () => {
    expect(
      chatLastNeedsYouAt({
        createdAt: '2026-10-12T08:00:00Z',
        messages: [
          { role: 'assistant', content: 'Working on it.', completedAt: '2026-10-12T10:00:00Z' },
        ] as never,
      }),
    ).toBe('2026-10-12T08:00:00Z')
  })
})
