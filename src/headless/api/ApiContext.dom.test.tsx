import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROCESS_DECISION_CLIENTS } from 'thefactory-tools/constants'
import { ApiProvider } from './ApiContext'

const { configureBackendClient } = vi.hoisted(() => ({
  configureBackendClient: vi.fn(() => () => undefined),
}))

vi.mock('./bootstrap', () => ({ configureBackendClient }))
vi.mock('./AuthContext', () => ({
  useAuth: () => ({ token: null, markUnauthorized: vi.fn(), clearUnauthorized: vi.fn() }),
}))

afterEach(() => {
  cleanup()
  configureBackendClient.mockClear()
})

describe('ApiProvider', () => {
  it('configures the backend client for the app it is', () => {
    for (const app of PROCESS_DECISION_CLIENTS) {
      configureBackendClient.mockClear()
      render(
        <ApiProvider apiBaseUrl={`http://backend-${app}:7001`} wsBaseUrl={null} client={app}>
          <span />
        </ApiProvider>,
      )
      expect(configureBackendClient).toHaveBeenCalledTimes(1)
      expect(configureBackendClient).toHaveBeenCalledWith(
        expect.objectContaining({ baseUrl: `http://backend-${app}:7001`, client: app }),
      )
      cleanup()
    }
  })

  it('leaves the backend client alone until it has a backend', () => {
    render(
      <ApiProvider apiBaseUrl={null} wsBaseUrl={null} client="desktop">
        <span />
      </ApiProvider>,
    )
    expect(configureBackendClient).not.toHaveBeenCalled()
  })
})
