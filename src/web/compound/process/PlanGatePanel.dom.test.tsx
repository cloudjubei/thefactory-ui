import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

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
    { id: 'f-kept-1', title: 'Icons readable on dark', mark: 'unchanged', changed: [] },
    { id: 'f-dropped', title: 'Hand-picked palette', mark: 'dropped', changed: [] },
    { id: 'f-kept-2', title: 'Theme tokens', mark: 'unchanged', changed: [] },
  ],
  questions: [],
  changeRequests: [],
  notReady: [],
}

const viewOf = (features: StoryPlanReading['view']['features']) =>
  storyPlanGateView({ view: { ...READING_VIEW, features } })

describe('PlanGatePanel — Changes', () => {
  it('lists only what the plan adds, changes or drops; what it keeps is in the count alone', () => {
    render(<PlanGatePanel view={viewOf(READING_VIEW.features)} changes={[]} />)
    expect(screen.getByText('Settings toggle')).toBeTruthy()
    expect(screen.getByText('Hand-picked palette')).toBeTruthy()
    expect(screen.queryByText('Icons readable on dark')).toBeNull()
    expect(screen.queryByText('Theme tokens')).toBeNull()
    expect(screen.getByText(/2 unchanged/)).toBeTruthy()
  })

  it('says no feature changes when the plan only changes the spec', () => {
    const kept = READING_VIEW.features.filter((f) => f.mark === 'unchanged')
    render(<PlanGatePanel view={viewOf(kept)} changes={[]} />)
    expect(screen.getByText(PLAN_GATE_CHANGES_COPY.noFeatureChanges)).toBeTruthy()
    expect(screen.queryByText('Theme tokens')).toBeNull()
  })

  it('still shows every feature before and after', () => {
    render(<PlanGatePanel view={viewOf(READING_VIEW.features)} changes={[]} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Before / after' }))
    expect(screen.getAllByText('Theme tokens').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Icons readable on dark').length).toBeGreaterThan(0)
  })
})

describe('PlanGatePanel — already built', () => {
  it('shows first what the planner found already built, by feature or the story, with where it is', () => {
    const view = storyPlanGateView({
      view: {
        ...READING_VIEW,
        built: [
          { featureId: 'f-kept-2', evidence: 'On dev in 4f2a.', at: 'T' },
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
