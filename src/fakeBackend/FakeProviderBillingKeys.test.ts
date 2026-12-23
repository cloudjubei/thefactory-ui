import { describe, expect, it } from 'vitest'

import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeProviderBillingKeys } from './FakeProviderBillingKeys'

const NOW = Date.parse('2026-12-21T09:00:00.000Z')

class Refused extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const refuse = (status: 409 | 422, message: string): never => {
  throw new Refused(status, message)
}
const missing = (message: string): never => {
  throw new Refused(404, message)
}

function setup() {
  const socket = new FakeBackendSocket()
  const events: string[] = []
  socket.onSend((event) => events.push(event.event))
  return { keys: new FakeProviderBillingKeys(socket, () => NOW), events }
}

describe('FakeProviderBillingKeys', () => {
  it('starts with no key: the Anthropic account the fake API key makes reads none', () => {
    const { keys } = setup()
    expect(keys.list()).toEqual([])
    expect(keys.rows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'none:anthropic',
          provider: 'anthropic',
          state: 'none',
          covers: { signIns: [], apiKeys: ['cfg-1'] },
        }),
      ]),
    )
  })

  it('saves and pulls a key the provider accepts, and broadcasts the change', () => {
    const { keys, events } = setup()
    const key = keys.add({ provider: 'anthropic', key: 'fake-admin-123' }, refuse)
    expect(key).toMatchObject({
      id: 'key-anthropic',
      state: 'saved',
      pulledAt: '2026-12-21T09:00:00.000Z',
    })
    expect(keys.rows().find((row) => row.provider === 'anthropic')).toMatchObject({
      id: 'key-anthropic',
      state: 'saved',
      billedThisMonthMicroUSD: 14_000_000,
    })
    expect(events).toEqual(['usage:summaries-updated'])
  })

  it('refuses any other key with 422 and saves nothing', () => {
    const { keys, events } = setup()
    let refused: Refused | undefined
    try {
      keys.add({ provider: 'anthropic', key: 'not-an-admin-key' }, refuse)
    } catch (err) {
      refused = err as Refused
    }
    expect(refused).toMatchObject({
      status: 422,
      message:
        'Anthropic refused this key: it may be revoked or not an admin key. Nothing was saved.',
    })
    expect(keys.list()).toEqual([])
    expect(events).toEqual([])
  })

  it('refuses the same key saved again with 409, and saves a new one', () => {
    const { keys } = setup()
    keys.add({ provider: 'anthropic', key: 'fake-admin-123' }, refuse)
    expect(() => keys.add({ provider: 'anthropic', key: 'fake-admin-123' }, refuse)).toThrow(
      'This key is already saved',
    )
    expect(keys.add({ provider: 'anthropic', key: 'fake-admin-456' }, refuse).state).toBe('saved')
  })

  it('pulls and removes a saved key, each broadcast, and refuses one it does not hold', () => {
    const { keys, events } = setup()
    keys.add({ provider: 'anthropic', key: 'fake-admin-123' }, refuse)
    expect(keys.pull('key-anthropic', missing).pulledAt).toBe('2026-12-21T09:00:00.000Z')
    keys.remove('key-anthropic', missing)
    expect(keys.rows()[0]?.state).toBe('none')
    expect(events).toHaveLength(3)
    expect(() => keys.pull('key-anthropic', missing)).toThrow(
      "No provider billing key 'key-anthropic'.",
    )
  })
})
