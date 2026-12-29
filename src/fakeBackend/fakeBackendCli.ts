import { randomUUID } from 'node:crypto'
import { FAKE_BACKEND_TOKEN_PREFIX, FAKE_GOAL_LOOP_SCENE_ENV } from './fakeBackendConstants'
import { fakeBackendRoutes } from './fakeBackendRoutes'
import { FAKE_GOAL_LOOP_TICK_MS } from './fixtures/goalLoopConstants'
import { FakeBackendSocket } from './FakeBackendSocket'
import { FakeBackendServer } from './FakeBackendServer'
import { readFakeBackendOptions } from './fakeBackendUtils'

/** Starts the fake from a command line. A token it was told stays out of its output. */
export async function startFakeBackendCli(
  argv: readonly string[],
  env: Record<string, string | undefined>,
  log: (line: string) => void,
): Promise<FakeBackendServer> {
  const { port, token, tokenGenerated } = readFakeBackendOptions(
    argv,
    env,
    () => `${FAKE_BACKEND_TOKEN_PREFIX}${randomUUID()}`,
  )
  const socket = new FakeBackendSocket()
  const server = new FakeBackendServer({
    token,
    port,
    routes: fakeBackendRoutes(socket, {
      goalLoopScene: env[FAKE_GOAL_LOOP_SCENE_ENV] || undefined,
      goalLoopTickMs: FAKE_GOAL_LOOP_TICK_MS,
    }),
    socket,
    log,
  })
  await server.start()
  log(`Fake backend on ${server.url}`)
  if (tokenGenerated) log(`Throwaway token: ${token}`)
  return server
}
