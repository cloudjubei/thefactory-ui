// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { HAND_FINISH_SCENES } from './handFinish'
import { HAND_FINISH_STORY_RUN, HAND_FINISH_STORY_RUN_ID } from './handFinishFixtures'

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
afterEach(cleanup)

const state = (id: string) =>
  HAND_FINISH_SCENES.find((s) => s.id === 'stop-hand-finish')!.states.find((s) => s.id === id)!

describe('“Finished it myself” at a feature’s stop, on the story’s page', () => {
  it('sends a whole-run step to the story run with the story’s stop', async () => {
    render(<>{state('whole-run-sending').render()}</>)
    await waitFor(
      () => {
        const sent = screen.getByTestId('sent-readout').textContent ?? ''
        expect(sent).toContain(`"runId": "${HAND_FINISH_STORY_RUN_ID}"`)
        expect(sent).toContain('"toStepId": "checks"')
        expect(sent).toContain(`"parkedAt": ${HAND_FINISH_STORY_RUN.park!.parkedAt}`)
      },
      { timeout: 8_000 },
    )
  }, 15_000)
})
