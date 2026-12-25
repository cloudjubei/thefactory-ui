import type { AxiosAdapter, AxiosResponse } from 'axios'
import { answerFakeRequest, matchFakeRoute } from '../fakeBackendUtils'
import type { FakeRoute } from '../fakeBackendTypes'

const TOKEN = 'fake-in-a-test'

/** One request the client made: the route that took it as the API types spell it, and its body. */
export type FakeRequestMade = { route: string | undefined; body: unknown }

/**
 * Answers the generated client from the fake backend's routes, with nothing on
 * the network: a refusal arrives as the real one does. `onRequest` is told each
 * request, and may refuse it with a status and a body of its own.
 */
export function fakeBackendAdapter(
  routes: readonly FakeRoute[],
  onRequest: (made: FakeRequestMade) => { status: number; body: unknown } | undefined | void,
): AxiosAdapter {
  return async (config) => {
    const { pathname, searchParams: query } = new URL(config.url ?? '', 'http://fake.invalid')
    const method = (config.method ?? 'get').toUpperCase()
    const body: unknown = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    const match = matchFakeRoute(routes, method, pathname)
    const { status, body: data } =
      onRequest({ route: match && `${method} ${match.route.path}`, body }) ??
      answerFakeRequest(
        { method, pathname, query, authorization: `Bearer ${TOKEN}`, body },
        { routes, token: TOKEN },
      )
    const response: AxiosResponse = { data, status, statusText: '', headers: {}, config }
    if (status < 400) return response
    const failure = new Error(`Request failed with status code ${status}`)
    throw Object.assign(failure, { isAxiosError: true, config, response })
  }
}
