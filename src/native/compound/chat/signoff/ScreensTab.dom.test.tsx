import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Image: () => null,
  ScrollView: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Pressable: ({
    children,
    accessibilityLabel,
  }: {
    children?: ReactNode
    accessibilityLabel?: string
  }) => <button aria-label={accessibilityLabel}>{children}</button>,
}))
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../icons', () => ({
  IconDownload: () => null,
  IconVideo: () => <span data-testid="motion-icon" />,
}))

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

describe('ScreensTab motion clip (native)', () => {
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
    expect(screen.getAllByTestId('motion-icon')).toHaveLength(1)
  })
})
