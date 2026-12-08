import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Pressable: ({ children, onPress }: { children?: ReactNode; onPress?: () => void }) => (
    <button onClick={onPress}>{children}</button>
  ),
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

vi.mock('./PlanGateFeatureChanges', () => ({
  default: ({ feature }: { feature: { title: string } }) => <span>{feature.title}</span>,
}))
vi.mock('./PlanGateMarkChip', () => ({ default: () => null }))

import type { StoryPlanReading } from 'thefactory-tools/types'

import { PLAN_GATE_CHANGES_COPY, storyPlanGateView } from '../../../headless'
import PlanGatePanel from './PlanGatePanel'

afterEach(cleanup)

const READING_VIEW: StoryPlanReading['view'] = {
  storyId: 's',
  runId: 'r',
  spec: [{ field: 'description', before: 'Old.', after: 'New.' }],
  features: [
    { id: 'f-new', title: 'Settings toggle', mark: 'new', changed: [] },
    { id: 'f-kept', title: 'Theme tokens', mark: 'unchanged', changed: [] },
  ],
  questions: [],
  changeRequests: [],
  notReady: [],
}

const viewOf = (features: StoryPlanReading['view']['features']) =>
  storyPlanGateView({ view: { ...READING_VIEW, features } })

describe('native PlanGatePanel — Changes', () => {
  it('lists only what the plan changes; what it keeps is in the count alone', () => {
    render(<PlanGatePanel view={viewOf(READING_VIEW.features)} changes={[]} />)
    expect(screen.getByText('Settings toggle')).toBeTruthy()
    expect(screen.queryByText('Theme tokens')).toBeNull()
  })

  it('says no feature changes when the plan only changes the spec', () => {
    render(<PlanGatePanel view={viewOf([READING_VIEW.features[1]!])} changes={[]} />)
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.noFeatureChanges)).toBeTruthy()
  })
})
