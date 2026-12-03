import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Image: () => null,
  ActivityIndicator: () => null,
  Pressable: ({
    children,
    accessibilityLabel,
  }: {
    children?: ReactNode
    accessibilityLabel?: string
  }) => <button aria-label={accessibilityLabel}>{children}</button>,
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../icons', () => ({
  IconChevronRight: () => null,
  IconDownload: () => null,
  IconVideo: () => <span data-testid="motion-icon" />,
}))

import {
  SCREEN_PAIR_MOTION_LABEL,
  type EvidenceTile,
  type ProofPairView,
  type ScreenPair,
  type VerifyProofView,
} from '../../../headless'
import ProofScreens from './ProofScreens'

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

const screenOf = (
  key: string,
  title: string,
  after: EvidenceTile,
  recording?: EvidenceTile,
): ScreenPair => ({
  key,
  index: key === 'login' ? 1 : 2,
  title,
  class: 'changed',
  after,
  ...(recording ? { recording } : {}),
})

const pairOf = (screenPair: ScreenPair): ProofPairView => ({
  key: screenPair.key,
  index: screenPair.index,
  subject: screenPair.title,
  counted: true,
  newScreen: false,
  beforeId: `before-${screenPair.key}`,
  afterId: screenPair.after!.ref.id,
  before: undefined,
  after: screenPair.after,
  beforeAbsent: undefined,
  afterAbsent: undefined,
  change: 'changed',
  sameScreen: undefined,
  verdict: 'Shows the change',
  marker: undefined,
  missing: [],
})

const login = screenOf('login', 'login', still('a', 'login'), clip)
const settings = screenOf('settings', 'settings', still('b', 'settings'))

const view: VerifyProofView = {
  header: undefined,
  pairs: [pairOf(login), pairOf(settings)],
  countedCount: 2,
  newScreens: [],
  unpaired: [],
  restsOnScreens: true,
  recordings: [],
  videoPairs: [],
  summary: { tone: 'done', text: '2 pairs show the change' },
  screens: [login, settings],
  notShown: [],
}

describe('ProofScreens motion clip (native)', () => {
  it('marks only the thumbnail whose screen has a clip', () => {
    render(<ProofScreens view={view} onOpen={() => undefined} onRequestImage={() => undefined} />)
    expect(
      screen.getByRole('button', { name: `Compare login — ${SCREEN_PAIR_MOTION_LABEL}` }),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Compare settings' })).toBeTruthy()
    expect(screen.getAllByTestId('motion-icon')).toHaveLength(1)
  })
})
