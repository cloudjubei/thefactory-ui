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

describe('native PlanGatePanel — already built', () => {
  it('shows first what the planner found already built, by feature or the story, with where it is', () => {
    const view = storyPlanGateView({
      view: {
        ...READING_VIEW,
        built: [
          { featureId: 'f-kept', evidence: 'On dev in 4f2a.', at: 'T' },
          { evidence: 'All of it ships on dev.', at: 'T' },
        ],
      },
    })
    render(<PlanGatePanel view={view} changes={[]} />)
    expect(screen.getByText('Already built')).toBeTruthy()
    expect(screen.getByText('Theme tokens')).toBeTruthy()
    expect(screen.getByText('— On dev in 4f2a.')).toBeTruthy()
    expect(screen.getByText('The story')).toBeTruthy()
    expect(screen.getByText('— All of it ships on dev.')).toBeTruthy()
  })

  it('shows no such section when nothing is flagged', () => {
    render(<PlanGatePanel view={storyPlanGateView({ view: READING_VIEW })} changes={[]} />)
    expect(screen.queryByText('Already built')).toBeNull()
  })
})
