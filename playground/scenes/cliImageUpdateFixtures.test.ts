import { describe, expect, it } from 'vitest'
import {
  FAKE_CLI_IMAGE_BUILD_FAILED,
  FAKE_CLI_IMAGE_START_DELAY_MS,
} from '../../src/fakeBackend/fixtures/cliImages'
import { createCliImageUpdateLive } from './cliImageUpdateFixtures'
import { FixtureRefusal } from './onFixtures'

async function until(done: () => boolean) {
  for (let i = 0; i < 40; i++) {
    if (done()) return
    await Promise.resolve()
  }
}

describe('cli-image-update available fixture', () => {
  it('delays the start, then streams Claude Code to success and Cursor Agent to failure', async () => {
    const waits: number[] = []
    const live = createCliImageUpdateLive({
      startDelayMs: FAKE_CLI_IMAGE_START_DELAY_MS,
      stepDelayMs: 0,
      wait: async (ms) => {
        waits.push(ms)
      },
    })
    const events: Array<{ event: string; data: unknown }> = []
    live.socket.onSend((item) => events.push(item))

    const before = live.list()
    expect(before.images.find((row) => row.cli === 'claude-code')).toMatchObject({
      state: 'update-available',
      installed: '1.0.0',
      latest: '1.1.0',
    })
    expect(before.images.find((row) => row.cli === 'cursor-agent')).toMatchObject({
      state: 'update-available',
    })

    const started = live.start({ cli: 'claude-code' })
    expect(live.list().images.find((row) => row.cli === 'claude-code')?.state).toBe(
      'update-available',
    )
    await started
    expect(waits[0]).toBe(FAKE_CLI_IMAGE_START_DELAY_MS)
    await until(() => events.some((item) => (item.data as { type: string }).type === 'completed'))
    expect(live.list().images.find((row) => row.cli === 'claude-code')).toMatchObject({
      state: 'up-to-date',
      installed: '1.1.0',
    })

    await live.start({ cli: 'cursor-agent' })
    await until(() => events.some((item) => (item.data as { type: string }).type === 'error'))
    expect(live.list().images.find((row) => row.cli === 'cursor-agent')).toMatchObject({
      state: 'update-available',
      installed: '1.0.0',
      update: { status: 'failed', error: FAKE_CLI_IMAGE_BUILD_FAILED },
    })
  })

  it('refuses a Codex start after the delay', async () => {
    const live = createCliImageUpdateLive({
      startDelayMs: 0,
      stepDelayMs: 0,
      wait: async () => {},
    })
    await expect(live.start({ cli: 'codex' })).rejects.toBeInstanceOf(FixtureRefusal)
  })
})
