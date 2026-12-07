import { afterEach, describe, expect, it, vi } from 'vitest'
import { client } from './generated/client.gen'
import { readJiraMoveAsk } from './jiraMoveAskApi'

afterEach(() => {
  vi.restoreAllMocks()
})

const answering = (data: unknown) =>
  vi.spyOn(client, 'get').mockResolvedValue({ data } as Awaited<ReturnType<typeof client.get>>)

describe('readJiraMoveAsk', () => {
  it('reads the ask’s move by its id, the id kept to one path segment', async () => {
    const get = answering({ to: { status: 'In Progress', statusCategory: 'indeterminate' } })
    await expect(readJiraMoveAsk('a/1')).resolves.toEqual({
      status: 'In Progress',
      statusCategory: 'indeterminate',
    })
    expect(get).toHaveBeenCalledWith({
      url: '/api/v1/cli-runs/actions/a%2F1/jira-move',
      throwOnError: true,
    })
  })

  it('keeps a status with no category as it is', async () => {
    answering({ to: { status: 'In Review' } })
    await expect(readJiraMoveAsk('a1')).resolves.toEqual({ status: 'In Review' })
  })

  it.each<[string, unknown]>([
    ['nothing', {}],
    ['no body', undefined],
    ['a target that is not a status', { to: { status: 3 } }],
  ])('says nothing when the answer names %s', async (_name, data) => {
    answering(data)
    await expect(readJiraMoveAsk('a1')).resolves.toBeUndefined()
  })

  it('drops a category that is not text', async () => {
    answering({ to: { status: 'Done', statusCategory: 7 } })
    await expect(readJiraMoveAsk('a1')).resolves.toEqual({ status: 'Done' })
  })

  it('throws what the request threw', async () => {
    vi.spyOn(client, 'get').mockRejectedValue(new Error('offline'))
    await expect(readJiraMoveAsk('a1')).rejects.toThrow('offline')
  })
})
