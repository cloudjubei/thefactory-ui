// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { client } from '../../src/headless/api/generated/client.gen'
import { AGENT_PAUSE_SCENES } from './agentPause'
import { COMMITTED_NOTHING_SCENES } from './committedNothing'
import { GROUP_RUN_HEADER_SCENES } from './groupRunHeader'

/** The client as this file found it, put back so a later test is not left on the fixture adapter. */
const before = client.getConfig()

class StillResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => vi.stubGlobal('ResizeObserver', StillResizeObserver))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  client.setConfig({
    adapter: before.adapter,
    baseURL: before.baseURL,
  } as Parameters<typeof client.setConfig>[0])
  client.instance.interceptors.request.clear()
  client.instance.interceptors.response.clear()
})

function show(
  scenes:
    | typeof AGENT_PAUSE_SCENES
    | typeof COMMITTED_NOTHING_SCENES
    | typeof GROUP_RUN_HEADER_SCENES,
  sceneId: string,
  stateId: string,
) {
  const scene = scenes.find((one) => one.id === sceneId)
  const state = scene?.states.find((one) => one.id === stateId)
  if (!state) throw new Error(`The ${sceneId} scene has no ${stateId} state`)
  return render(state.render())
}

describe('connected run pages and the slots fixture', () => {
  it('still draws a connected run header after GET /api/v1/process-runs/slots, even when the scene answers any run id', async () => {
    const view = show(AGENT_PAUSE_SCENES, 'agent-pause', 'can-resume')
    await waitFor(() => expect(view.getByText('Hot-seat play')).toBeTruthy(), { timeout: 10000 })
    await waitFor(
      () => expect(view.getByRole('button', { name: /Run slots, 7\/10/ })).toBeTruthy(),
      { timeout: 10000 },
    )
    expect(view.getByText('Hot-seat play')).toBeTruthy()
  }, 15000)

  it('answers the group header slots read on a scene that only names the group run', async () => {
    const view = show(COMMITTED_NOTHING_SCENES, 'group-leg-committed-nothing', 'group-going')
    await waitFor(
      () => expect(view.getByRole('button', { name: /Run slots, 7\/10/ })).toBeTruthy(),
      { timeout: 10000 },
    )
  }, 15000)

  it('answers the presentational group-run header slots read', async () => {
    const view = show(GROUP_RUN_HEADER_SCENES, 'group-run-header', 'running')
    await waitFor(
      () => expect(view.getByRole('button', { name: /Run slots, 7\/10/ })).toBeTruthy(),
      { timeout: 10000 },
    )
    expect(view.getByText('ABC-412 Renewal reminders')).toBeTruthy()
  }, 15000)
})
