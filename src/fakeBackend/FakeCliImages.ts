import type {
  CliTool,
  ListCliImageVersionsResponse,
  StartCliImageUpdateData,
} from '../headless/api/generated/types.gen'
import type { FakeBackendSocket } from './FakeBackendSocket'
import {
  FAKE_CLI_IMAGE_BUILD_FAILED,
  FAKE_CLI_IMAGE_OUTCOME,
  FAKE_CLI_IMAGE_START_DELAY_MS,
  FAKE_CLI_IMAGE_START_FAILED,
  FAKE_CLI_IMAGE_STEP_DELAY_MS,
  FAKE_CLI_IMAGES,
} from './fixtures/cliImages'

type ImageRow = ListCliImageVersionsResponse['images'][number]
type ImageUpdate = NonNullable<ImageRow['update']>
type Refuse = (status: 409 | 422 | 503, message: string) => never

export type FakeCliImagesOptions = {
  startDelayMs?: number
  stepDelayMs?: number
  wait?: (ms: number) => Promise<void>
  now?: () => number
}

const defaultWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * CLI sandbox images as the fake backend holds them: a delayed start, then a
 * fixed stream of `cli:image-update` events. Claude Code succeeds, Cursor Agent
 * fails the build, Codex refuses the start, Antigravity succeeds. One per route table.
 */
export class FakeCliImages {
  private readonly _images: ImageRow[]
  private readonly _socket: FakeBackendSocket
  private readonly _startDelayMs: number
  private readonly _stepDelayMs: number
  private readonly _wait: (ms: number) => Promise<void>
  private readonly _now: () => number
  private _next = 1

  constructor(socket: FakeBackendSocket, options: FakeCliImagesOptions = {}) {
    this._socket = socket
    this._images = FAKE_CLI_IMAGES.images.map((row) => ({ ...row }))
    this._startDelayMs = options.startDelayMs ?? FAKE_CLI_IMAGE_START_DELAY_MS
    this._stepDelayMs = options.stepDelayMs ?? FAKE_CLI_IMAGE_STEP_DELAY_MS
    this._wait = options.wait ?? defaultWait
    this._now = options.now ?? Date.now
  }

  list(): ListCliImageVersionsResponse {
    return {
      docker: 'ok',
      images: this._images.map((row) => ({ ...row, update: row.update && { ...row.update } })),
    }
  }

  async start(
    body: StartCliImageUpdateData['body'] | undefined,
    refuse: Refuse,
  ): Promise<{ updateId: string }> {
    await this._wait(this._startDelayMs)
    const cli = body?.cli
    const row = this._images.find((item) => item.cli === cli)
    if (!cli || !row) refuse(422, `No fake CLI image for '${cli ?? ''}'.`)
    const outcome = FAKE_CLI_IMAGE_OUTCOME[cli] ?? 'succeed'
    if (outcome === 'fail-start') refuse(503, FAKE_CLI_IMAGE_START_FAILED)
    if (row.state === 'updating' && row.update?.status === 'building') {
      refuse(409, 'An image build is already running for this CLI.')
    }
    const updateId = `fake-cli-image-${this._next++}`
    const startedAt = new Date(this._now()).toISOString()
    const targetVersion = body?.version ?? row.latest ?? ''
    this._write(cli, {
      ...row,
      state: 'updating',
      update: {
        updateId,
        cli,
        targetVersion,
        status: 'building',
        startedAt,
        logTail: '',
      },
    })
    void this._run(cli, updateId, outcome, targetVersion)
    return { updateId }
  }

  private _write(cli: CliTool, next: ImageRow): void {
    const index = this._images.findIndex((row) => row.cli === cli)
    if (index >= 0) this._images[index] = next
  }

  private _row(cli: CliTool): ImageRow | undefined {
    return this._images.find((row) => row.cli === cli)
  }

  private _patchUpdate(cli: CliTool, patch: Partial<ImageUpdate>): ImageUpdate | undefined {
    const row = this._row(cli)
    if (!row?.update) return undefined
    const update = { ...row.update, ...patch }
    this._write(cli, { ...row, update })
    return update
  }

  private async _run(
    cli: CliTool,
    updateId: string,
    outcome: 'succeed' | 'fail-build',
    targetVersion: string,
  ): Promise<void> {
    const emit = (type: string, event: Record<string, string>) => {
      this._socket.emit('cli:image-update', { updateId, cli, type, event: { updateId, ...event } })
    }
    await this._wait(this._stepDelayMs)
    this._patchUpdate(cli, { phase: 'building' })
    emit('phase', { phase: 'building' })
    await this._wait(this._stepDelayMs)
    const chunk = `Building ${cli} ${targetVersion}\n`
    const current = this._patchUpdate(cli, { logTail: chunk })
    emit('chunk', { chunk })
    await this._wait(this._stepDelayMs)
    this._patchUpdate(cli, { phase: 'verifying' })
    emit('phase', { phase: 'verifying' })
    if (outcome === 'fail-build') {
      await this._wait(this._stepDelayMs)
      const row = this._row(cli)
      if (row?.update) {
        this._write(cli, {
          ...row,
          state: 'update-available',
          update: {
            ...row.update,
            status: 'failed',
            error: FAKE_CLI_IMAGE_BUILD_FAILED,
            finishedAt: new Date(this._now()).toISOString(),
            logTail: current?.logTail ?? chunk,
          },
        })
      }
      emit('error', { error: FAKE_CLI_IMAGE_BUILD_FAILED })
      return
    }
    await this._wait(this._stepDelayMs)
    this._patchUpdate(cli, { phase: 'promoting' })
    emit('phase', { phase: 'promoting' })
    await this._wait(this._stepDelayMs)
    this._patchUpdate(cli, { phase: 'restarting-sessions' })
    emit('phase', { phase: 'restarting-sessions' })
    await this._wait(this._stepDelayMs)
    const row = this._row(cli)
    if (row?.update) {
      this._write(cli, {
        ...row,
        state: 'up-to-date',
        installed: targetVersion,
        latest: targetVersion,
        update: {
          ...row.update,
          status: 'succeeded',
          installedAfter: targetVersion,
          finishedAt: new Date(this._now()).toISOString(),
        },
      })
    }
    emit('completed', { installedVersion: targetVersion })
  }
}
