// @vitest-environment jsdom
import { StrictMode } from 'react'
import { cleanup, render, waitFor } from '@testing-library/react'
import type { InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { ApiProvider, AuthProvider } from 'thefactory-ui/headless'
import { client } from '../../src/headless/api/generated/client.gen'
import { FAKE_GIT_CREDENTIALS } from '../../src/fakeBackend/fixtures/account'
import { SignedInLine } from '../SignedInLine'
import { playgroundTokenStorage } from '../session'
import { OnFixtures } from './onFixtures'

const SESSION_URL = 'http://127.0.0.1:9'
const SESSION_TOKEN = 'fake-token'

type SeenCall = { url: string; authorization: string | undefined }

/** The client as this file found it, put back so a later test is not left on the fixture adapter. */
const before = client.getConfig()

function authorizationOf(config: InternalAxiosRequestConfig): string | undefined {
  const value = config.headers.get('Authorization')
  return value == null ? undefined : String(value)
}

/**
 * Answers the way the fake server does for the two reads the start screen makes,
 * and records them. A scene's in-page adapter must not be the one that answers
 * the account read after the scene is gone.
 */
function sessionAdapter(seen: SeenCall[]) {
  return async (config: InternalAxiosRequestConfig) => {
    const url = String(config.url ?? '')
    seen.push({ url, authorization: authorizationOf(config) })
    const path = url.split('?')[0] ?? url
    if (path.endsWith('/health/startup')) {
      return {
        data: { serving: true, ready: true },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    if (path.endsWith('/api/v1/git-credentials')) {
      return { data: FAKE_GIT_CREDENTIALS, status: 200, statusText: 'OK', headers: {}, config }
    }
    return {
      data: { error: 'not in this test' },
      status: 404,
      statusText: 'Not Found',
      headers: {},
      config,
    }
  }
}

/**
 * The design frame's page: one session around a scene, a second scene, two
 * scenes at once, or the start screen. Changing which one is shown does not
 * reload, and does not remount the session.
 */
function Frame({ scene }: { scene: 'one' | 'two' | 'both' | 'index' }) {
  let page
  if (scene === 'index') page = <SignedInLine />
  else if (scene === 'both') {
    page = (
      <>
        <OnFixtures>
          <p>first</p>
        </OnFixtures>
        <OnFixtures>
          <p>second</p>
        </OnFixtures>
      </>
    )
  } else {
    page = (
      <OnFixtures key={scene}>
        <p>{scene}</p>
      </OnFixtures>
    )
  }
  return (
    <StrictMode>
      <AuthProvider storage={playgroundTokenStorage(SESSION_TOKEN)}>
        <ApiProvider apiBaseUrl={SESSION_URL} wsBaseUrl={null} client="web">
          {page}
        </ApiProvider>
      </AuthProvider>
    </StrictMode>
  )
}

/** The start screen's account read, through the session's own address and token. */
async function expectSessionAccount(view: ReturnType<typeof render>, seen: SeenCall[]) {
  await waitFor(() => {
    const text = view.getByRole('status').textContent ?? ''
    expect(text, text).toBe('Signed in as fake-user')
  })
  const account = seen.filter((call) => call.url.includes('/api/v1/git-credentials'))
  expect(account.length).toBeGreaterThan(0)
  for (const call of account) {
    expect(call.url).toContain(`${SESSION_URL}/api/v1/git-credentials`)
    expect(call.authorization).toBe(`Bearer ${SESSION_TOKEN}`)
  }
}

afterEach(() => {
  cleanup()
  client.setConfig({
    adapter: before.adapter,
    baseURL: before.baseURL,
  } as Parameters<typeof client.setConfig>[0])
  client.instance.interceptors.request.clear()
  client.instance.interceptors.response.clear()
})

describe('OnFixtures client adapter', () => {
  function sessionClient(seen: SeenCall[]) {
    client.setConfig({
      baseURL: SESSION_URL,
      adapter: sessionAdapter(seen),
    } as Parameters<typeof client.setConfig>[0])
  }

  it('puts the shared client back when a scene unmounts so the start screen reads the account', async () => {
    const seen: SeenCall[] = []
    sessionClient(seen)

    const view = render(<Frame scene="one" />)
    expect(view.getByText('one')).toBeTruthy()

    view.rerender(<Frame scene="index" />)
    await expectSessionAccount(view, seen)
  })

  it('puts the shared client back after a second scene mounts, so the start screen still reads the account', async () => {
    const seen: SeenCall[] = []
    sessionClient(seen)

    const view = render(<Frame scene="one" />)
    expect(view.getByText('one')).toBeTruthy()

    view.rerender(<Frame scene="two" />)
    expect(view.getByText('two')).toBeTruthy()

    view.rerender(<Frame scene="index" />)
    await expectSessionAccount(view, seen)
  })

  it('puts the shared client back after two scenes were mounted together', async () => {
    const seen: SeenCall[] = []
    sessionClient(seen)

    const view = render(<Frame scene="both" />)
    expect(view.getByText('first')).toBeTruthy()
    expect(view.getByText('second')).toBeTruthy()

    view.rerender(<Frame scene="index" />)
    await expectSessionAccount(view, seen)
  })
})
