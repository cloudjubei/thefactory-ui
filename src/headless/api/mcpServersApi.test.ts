import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import {
  addMcpServer,
  clearMcpServerClient,
  listMcpServers,
  listMcpServerStatus,
  removeMcpServer,
  setMcpServerClient,
  setMcpServerToken,
  startMcpServerSignIn,
  testMcpServer,
} from './mcpServersApi'

const GROUP = { kind: 'group' as const, groupId: 'osc' }
const PROJECT = { kind: 'project' as const, projectId: 'web app' }

beforeEach(() => {
  for (const fn of Object.values(client)) {
    fn.mockReset()
    fn.mockResolvedValue({ data: 'answer' })
  }
})

describe('the MCP server calls', () => {
  it('read a group’s servers from the group route and a project’s from its own, id encoded', async () => {
    expect(await listMcpServers(GROUP)).toBe('answer')
    expect(await listMcpServers(PROJECT)).toBe('answer')
    expect(client.get.mock.calls.map(([options]) => options.url)).toEqual([
      '/api/v1/projects-groups/osc/mcp-servers',
      '/api/v1/projects/web%20app/mcp-servers',
    ])
  })

  it('read the status under the owner', async () => {
    await listMcpServerStatus(GROUP)
    expect(client.get).toHaveBeenCalledWith({
      url: '/api/v1/projects-groups/osc/mcp-servers/status',
      throwOnError: true,
    })
  })

  it('add a server with its name, URL and way of signing in', async () => {
    const input = { name: 'Zenor', url: 'https://a.example.com', authType: 'oauth' as const }
    await addMcpServer(PROJECT, input)
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/projects/web%20app/mcp-servers',
      body: input,
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it('remove a server by its id', async () => {
    await removeMcpServer(GROUP, 'a/b')
    expect(client.delete).toHaveBeenCalledWith({
      url: '/api/v1/projects-groups/osc/mcp-servers/a%2Fb',
      throwOnError: true,
    })
  })

  it('send a token to its own route, and nothing back to the caller', async () => {
    expect(await setMcpServerToken(GROUP, 's1', 'secret')).toBeUndefined()
    expect(client.put).toHaveBeenCalledWith({
      url: '/api/v1/projects-groups/osc/mcp-servers/s1/token',
      body: { token: 'secret' },
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it('start a sign-in with no body, and answer the session the app shows', async () => {
    client.post.mockResolvedValue({ data: { session: { id: 'sess-1' } } })
    expect(await startMcpServerSignIn(GROUP, 's1')).toEqual({ id: 'sess-1' })
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/projects-groups/osc/mcp-servers/s1/sign-in',
      throwOnError: true,
    })
  })

  it('test a server through whichever owner shows it', async () => {
    await testMcpServer(PROJECT, 's1')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/projects/web%20app/mcp-servers/s1/test',
      throwOnError: true,
    })
  })

  it('set a hand-registered client on its own route, answering the row', async () => {
    expect(
      await setMcpServerClient(PROJECT, 's1', {
        clientId: 'abc',
        clientSecret: 'shh',
        redirectUrl: 'https://example.com/back',
      }),
    ).toBe('answer')
    expect(client.put).toHaveBeenCalledWith({
      url: '/api/v1/projects/web%20app/mcp-servers/s1/client',
      body: { clientId: 'abc', clientSecret: 'shh', redirectUrl: 'https://example.com/back' },
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it('clear the client with no body, answering the row', async () => {
    expect(await clearMcpServerClient(GROUP, 's/1')).toBe('answer')
    expect(client.delete).toHaveBeenCalledWith({
      url: '/api/v1/projects-groups/osc/mcp-servers/s%2F1/client',
      throwOnError: true,
    })
  })
})
