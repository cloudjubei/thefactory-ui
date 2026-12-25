import { AxiosError, type AxiosAdapter, type AxiosResponse } from 'axios'
import type { FakeRoute } from '../../../fakeBackend/fakeBackendTypes'
import { answerFakeRequest, matchFakeRoute } from '../../../fakeBackend/fakeBackendUtils'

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
    throw new AxiosError(
      `Request failed with status code ${status}`,
      undefined,
      config,
      undefined,
      response,
    )
  }
}
