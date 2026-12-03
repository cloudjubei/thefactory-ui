import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { SCREEN_PAIR_MOTION_LABEL, type EvidenceTile, type ScreenPair } from '../../../../headless'
import ScreensTab from './ScreensTab'

afterEach(cleanup)

const still = (id: string, subject: string): EvidenceTile => ({
  caption: subject,
  ref: {
    id,
    runId: 'run',
    projectId: 'project',
    kind: 'screenshot',
    path: `${id}.png`,
    mediaType: 'image/png',
    bytes: 10,
    createdAt: 1,
    subject,
    phase: 'after',
  },
})

const clip: EvidenceTile = {
  caption: 'recording',
  ref: {
    id: 'clip',
    runId: 'run',
    projectId: 'project',
    kind: 'recording',
    path: 'clip.mp4',
    mediaType: 'video/mp4',
    bytes: 10,
    createdAt: 2,
    subject: 'login',
  },
}

const pairs: ScreenPair[] = [
  {
    key: 'login',
    index: 1,
    title: 'login',
    class: 'new',
    after: still('a', 'login'),
    recording: clip,
  },
  { key: 'settings', index: 2, title: 'settings', class: 'new', after: still('b', 'settings') },
]

describe('ScreensTab motion clip', () => {
  it('marks only the screen the clip was filed under', () => {
    render(
      <ScreensTab
        pairs={pairs}
        onOpen={() => undefined}
        capturedLabel={undefined}
        onRequestImage={() => undefined}
      />,
    )
    expect(
      screen.getByRole('button', { name: `Compare login — ${SCREEN_PAIR_MOTION_LABEL}` }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Compare settings' })).toBeTruthy()
    expect(screen.getAllByTitle(SCREEN_PAIR_MOTION_LABEL)).toHaveLength(1)
  })
})
