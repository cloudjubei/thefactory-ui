import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { saveSlackThreadToKnowledge } from './slackThreadKnowledgeApi'

beforeEach(() => {
  client.post.mockReset().mockResolvedValue({ data: 'answer' })
})

describe('saveSlackThreadToKnowledge', () => {
  it('posts the thread under the group, id encoded, answering what it became', async () => {
    const body = { permalink: 'https://acme.slack.com/archives/C1/p1', projectId: 'web', story: {} }
    expect(await saveSlackThreadToKnowledge('o s c', body)).toBe('answer')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/groups/o%20s%20c/slack-thread-knowledge',
      body,
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })
})
