import type {
  CliTool,
  ListCliImageVersionsResponse,
  StartCliImageUpdateData,
} from '../../src/headless/api/generated/types.gen'
import {
  FAKE_CLI_IMAGE_BUILD_FAILED,
  FAKE_CLI_IMAGE_START_DELAY_MS,
  FAKE_CLI_IMAGE_START_FAILED,
  FAKE_CLI_IMAGE_STEP_DELAY_MS,
} from '../../src/fakeBackend/fixtures/cliImages'
import { FixtureRefusal, type FixtureRoutes } from './onFixtures'

/** One `cli:image-update` frame the live available fixture sends the page. */
export type CliImageUpdateSocketEvent = { event: string; data: unknown }

/** In-page stand-in for the fake backend socket: playground may not import that class. */
export class CliImageUpdateSocket {
  private readonly senders = new Set<(event: CliImageUpdateSocketEvent) => void>()

  emit(event: string, data: unknown): void {
    for (const send of this.senders) send({ event, data })
  }

  onSend(send: (event: CliImageUpdateSocketEvent) => void): () => void {
    this.senders.add(send)
    return () => {
      this.senders.delete(send)
    }
  }
}

const STAMP = { createdAt: '2026-11-20T09:00:00.000Z', updatedAt: '2026-11-20T09:00:00.000Z' }

const LOGINS = [
  { id: 'claude-work', cli: 'claude-code', name: 'Claude Code (work)', ...STAMP, fileNames: [] },
  { id: 'cursor-work', cli: 'cursor-agent', name: 'Cursor Agent (work)', ...STAMP, fileNames: [] },
  { id: 'codex-home', cli: 'codex', name: 'Codex (home)', ...STAMP, fileNames: [] },
]

const CHECKED = '2026-10-25T10:00:00.000Z'
/** A few seconds ago, so a starting or running build's timer is a small m:ss. */
const STARTED = new Date(Date.now() - 4000).toISOString()

export type CliImageUpdateSceneState =
  | 'available'
  | 'starting'
  | 'building'
  | 'succeeded'
  | 'failed'
  | 'start-failed'

type ImageRow = ListCliImageVersionsResponse['images'][number]
type ImageUpdate = NonNullable<ImageRow['update']>

const CLAUDE_AVAILABLE: ImageRow = {
  cli: 'claude-code',
  image: 'fake/claude-code',
  installed: '1.0.0',
  latest: '1.1.0',
  latestCheckedAt: CHECKED,
  state: 'update-available',
}

function imagesFor(state: CliImageUpdateSceneState): ListCliImageVersionsResponse {
  const claude: ImageRow =
    state === 'available' || state === 'start-failed'
      ? CLAUDE_AVAILABLE
      : state === 'starting'
        ? {
            ...CLAUDE_AVAILABLE,
            state: 'updating',
            update: {
              updateId: 'pending:claude-code',
              cli: 'claude-code',
              targetVersion: '1.1.0',
              status: 'building',
              startedAt: STARTED,
              logTail: '',
            },
          }
        : state === 'building'
          ? {
              ...CLAUDE_AVAILABLE,
              state: 'updating',
              update: {
                updateId: 'u-claude',
                cli: 'claude-code',
                targetVersion: '1.1.0',
                status: 'building',
                phase: 'verifying',
                startedAt: STARTED,
                logTail: 'Building claude-code 1.1.0\n',
              },
            }
          : state === 'succeeded'
            ? {
                ...CLAUDE_AVAILABLE,
                installed: '1.1.0',
                latest: '1.1.0',
                state: 'up-to-date',
                update: {
                  updateId: 'u-claude',
                  cli: 'claude-code',
                  targetVersion: '1.1.0',
                  status: 'succeeded',
                  startedAt: CHECKED,
                  finishedAt: CHECKED,
                  logTail: 'Building claude-code 1.1.0\n',
                  installedAfter: '1.1.0',
                },
              }
            : {
                ...CLAUDE_AVAILABLE,
                state: 'update-available',
                update: {
                  updateId: 'u-claude',
                  cli: 'claude-code',
                  targetVersion: '1.1.0',
                  status: 'failed',
                  phase: 'verifying',
                  startedAt: CHECKED,
                  finishedAt: CHECKED,
                  logTail: 'Building claude-code 1.1.0\n',
                  error: 'The new image did not report version 1.1.0.',
                },
              }
  return {
    docker: 'ok',
    images: [
      claude,
      {
        cli: 'cursor-agent',
        image: 'fake/cursor-agent',
        installed: '1.0.0',
        latest: '1.1.0',
        latestCheckedAt: CHECKED,
        state: 'update-available',
      },
      {
        cli: 'codex',
        image: 'fake/codex',
        latest: '1.1.0',
        latestCheckedAt: CHECKED,
        state: 'not-built',
      },
    ],
  }
}

const SETTINGS_READS: FixtureRoutes = {
  '/api/v1/cli-auth-caches': () => LOGINS,
  '/api/v1/cli-configs/active': () => ({
    activeCli: 'claude-code',
    activeCliCredentialId: 'claude-work',
    enabled: { 'claude-code': true, 'cursor-agent': true, codex: true },
  }),
  '/api/v1/cli-runs/subscription-windows': () => [],
  '/api/v1/cli-runs/probe/models': () => ({ models: [], efforts: [] }),
  '/api/v1/cli-runs/probe/capability': () => [],
}

/** CLI settings reads for the image-update scene, one list per state. */
export function cliImageUpdateRoutes(state: CliImageUpdateSceneState): FixtureRoutes {
  return {
    ...SETTINGS_READS,
    '/api/v1/cli-images': () => imagesFor(state),
    'POST /api/v1/cli-images/check': () => imagesFor(state),
    'POST /api/v1/cli-images/update': () => {
      if (state === 'start-failed') {
        throw new FixtureRefusal(503, { error: 'The image build could not be started.' })
      }
      return { updateId: 'u-claude' }
    },
  }
}

export type CliImageUpdateLiveOptions = {
  startDelayMs?: number
  stepDelayMs?: number
  wait?: (ms: number) => Promise<void>
  now?: () => number
}

const defaultWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * The available state as a live click: the start request waits, then Claude
 * Code's build succeeds and Cursor Agent's fails, with the same
 * `cli:image-update` stream the fake backend sends.
 */
export function createCliImageUpdateLive(options: CliImageUpdateLiveOptions = {}) {
  const socket = new CliImageUpdateSocket()
  const startDelayMs = options.startDelayMs ?? FAKE_CLI_IMAGE_START_DELAY_MS
  const stepDelayMs = options.stepDelayMs ?? FAKE_CLI_IMAGE_STEP_DELAY_MS
  const wait = options.wait ?? defaultWait
  const now = options.now ?? Date.now
  const checkedAt = new Date(now()).toISOString()
  let images: ImageRow[] = imagesFor('available').images.map((row) => ({
    ...row,
    latestCheckedAt: checkedAt,
  }))
  let next = 1

  const list = (): ListCliImageVersionsResponse => ({
    docker: 'ok',
    images: images.map((row) => ({ ...row, update: row.update && { ...row.update } })),
  })

  const write = (cli: CliTool, nextRow: ImageRow) => {
    images = images.map((row) => (row.cli === cli ? nextRow : row))
  }

  const rowOf = (cli: CliTool) => images.find((row) => row.cli === cli)

  const patchUpdate = (cli: CliTool, patch: Partial<ImageUpdate>): ImageUpdate | undefined => {
    const row = rowOf(cli)
    if (!row?.update) return undefined
    const update = { ...row.update, ...patch }
    write(cli, { ...row, update })
    return update
  }

  const run = async (
    cli: CliTool,
    updateId: string,
    outcome: 'succeed' | 'fail-build',
    targetVersion: string,
  ) => {
    const emit = (type: string, event: Record<string, string>) => {
      socket.emit('cli:image-update', { updateId, cli, type, event: { updateId, ...event } })
    }
    await wait(stepDelayMs)
    patchUpdate(cli, { phase: 'building' })
    emit('phase', { phase: 'building' })
    await wait(stepDelayMs)
    const chunk = `Building ${cli} ${targetVersion}\n`
    const current = patchUpdate(cli, { logTail: chunk })
    emit('chunk', { chunk })
    await wait(stepDelayMs)
    patchUpdate(cli, { phase: 'verifying' })
    emit('phase', { phase: 'verifying' })
    if (outcome === 'fail-build') {
      await wait(stepDelayMs)
      const row = rowOf(cli)
      if (row?.update) {
        write(cli, {
          ...row,
          state: 'update-available',
          update: {
            ...row.update,
            status: 'failed',
            error: FAKE_CLI_IMAGE_BUILD_FAILED,
            finishedAt: new Date(now()).toISOString(),
            logTail: current?.logTail ?? chunk,
          },
        })
      }
      emit('error', { error: FAKE_CLI_IMAGE_BUILD_FAILED })
      return
    }
    await wait(stepDelayMs)
    patchUpdate(cli, { phase: 'promoting' })
    emit('phase', { phase: 'promoting' })
    await wait(stepDelayMs)
    patchUpdate(cli, { phase: 'restarting-sessions' })
    emit('phase', { phase: 'restarting-sessions' })
    await wait(stepDelayMs)
    const row = rowOf(cli)
    if (row?.update) {
      write(cli, {
        ...row,
        state: 'up-to-date',
        installed: targetVersion,
        latest: targetVersion,
        update: {
          ...row.update,
          status: 'succeeded',
          installedAfter: targetVersion,
          finishedAt: new Date(now()).toISOString(),
        },
      })
    }
    emit('completed', { installedVersion: targetVersion })
  }

  const start = async (body: StartCliImageUpdateData['body'] | undefined) => {
    await wait(startDelayMs)
    const cli = body?.cli
    const row = cli ? rowOf(cli) : undefined
    if (!cli || !row) {
      throw new FixtureRefusal(422, { error: `No fake CLI image for '${cli ?? ''}'.` })
    }
    if (cli === 'codex') {
      throw new FixtureRefusal(503, { error: FAKE_CLI_IMAGE_START_FAILED })
    }
    if (row.state === 'updating' && row.update?.status === 'building') {
      throw new FixtureRefusal(409, { error: 'An image build is already running for this CLI.' })
    }
    const updateId = `playground-cli-image-${next++}`
    const startedAt = new Date(now()).toISOString()
    const targetVersion = body?.version ?? row.latest ?? ''
    const outcome = cli === 'cursor-agent' ? 'fail-build' : 'succeed'
    write(cli, {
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
    void run(cli, updateId, outcome, targetVersion)
    return { updateId }
  }

  const routes: FixtureRoutes = {
    ...SETTINGS_READS,
    '/api/v1/cli-images': () => list(),
    'POST /api/v1/cli-images/check': () => list(),
    'POST /api/v1/cli-images/update': (_params, _query, body) =>
      start(body as StartCliImageUpdateData['body'] | undefined),
  }

  return { socket, routes, list, start }
}
