import { describe, expect, it } from 'vitest'

import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeCliImages } from './FakeCliImages'
import {
  FAKE_CLI_IMAGE_BUILD_FAILED,
  FAKE_CLI_IMAGE_START_FAILED,
  FAKE_CLI_IMAGES,
} from './fixtures/cliImages'

class Refused extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const refuse = (status: 409 | 422 | 503, message: string): never => {
  throw new Refused(status, message)
}

function setup() {
  const socket = new FakeBackendSocket()
  const events: Array<{ event: string; data: unknown }> = []
  socket.onSend((item) => events.push(item))
  const images = new FakeCliImages(socket, {
    startDelayMs: 0,
    stepDelayMs: 0,
    wait: async () => {},
    now: () => Date.parse('2026-12-21T00:00:00.000Z'),
  })
  return { images, events }
}

describe('FakeCliImages', () => {
  it('starts with Claude Code and Cursor Agent behind, and Codex and Antigravity not built', () => {
    const { images } = setup()
    expect(images.list()).toEqual(FAKE_CLI_IMAGES)
  })

  async function until(done: () => boolean) {
    for (let i = 0; i < 40; i++) {
      if (done()) return
      await Promise.resolve()
    }
  }

  it('succeeds a Claude Code update and streams the phases', async () => {
    const { images, events } = setup()
    const started = await images.start({ cli: 'claude-code' }, refuse)
    expect(started.updateId).toMatch(/^fake-cli-image-/)
    await until(() => events.some((item) => (item.data as { type: string }).type === 'completed'))
    const claude = images.list().images.find((row) => row.cli === 'claude-code')
    expect(claude).toMatchObject({ state: 'up-to-date', installed: '1.1.0' })
    expect(events.map((item) => (item.data as { type: string }).type)).toEqual([
      'phase',
      'chunk',
      'phase',
      'phase',
      'phase',
      'completed',
    ])
  })

  it('fails a Cursor Agent build and leaves the previous image', async () => {
    const { images, events } = setup()
    await images.start({ cli: 'cursor-agent' }, refuse)
    await until(() => events.some((item) => (item.data as { type: string }).type === 'error'))
    const cursor = images.list().images.find((row) => row.cli === 'cursor-agent')
    expect(cursor).toMatchObject({
      state: 'update-available',
      installed: '1.0.0',
      update: { status: 'failed', error: FAKE_CLI_IMAGE_BUILD_FAILED },
    })
    expect(events.at(-1)?.data).toMatchObject({ type: 'error' })
  })

  it('refuses to start a Codex build', async () => {
    const { images } = setup()
    await expect(images.start({ cli: 'codex' }, refuse)).rejects.toMatchObject({
      status: 503,
      message: FAKE_CLI_IMAGE_START_FAILED,
    })
    expect(images.list().images.find((row) => row.cli === 'codex')?.state).toBe('not-built')
  })
})
