import { describe, expect, it } from 'vitest'
import {
  launchPlanningAsked,
  launchPlanningChoice,
  launchPlanningDefault,
  launchPlanningLine,
  launchPlanningMetadata,
  launchPlanningOffered,
} from './launchPlanning'
import { LAUNCH_PLANNING_COPY } from './launchPlanningConstants'

describe('launchPlanningOffered', () => {
  it('offers the toggle whenever the preview says whether the story plans first', () => {
    expect(launchPlanningOffered({ planning: true })).toBe(true)
    expect(launchPlanningOffered({ planning: false })).toBe(true)
    expect(launchPlanningOffered({})).toBe(false)
    expect(launchPlanningOffered(undefined)).toBe(false)
  })
})

describe('launchPlanningDefault', () => {
  it('starts planning on for a story that is not ready, off for a ready one', () => {
    expect(launchPlanningDefault({ planning: true })).toBe(true)
    expect(launchPlanningDefault({ planning: false })).toBe(false)
    expect(launchPlanningDefault({})).toBeUndefined()
    expect(launchPlanningDefault(null)).toBeUndefined()
  })
})

describe('launchPlanningChoice', () => {
  it('is on until the person turns it off', () => {
    expect(launchPlanningChoice(true, undefined)).toBe(true)
    expect(launchPlanningChoice(true, false)).toBe(false)
    expect(launchPlanningChoice(true, true)).toBe(true)
  })

  it('starts where the agent’s ask put it, the person’s pick over that', () => {
    expect(launchPlanningChoice(true, undefined, false)).toBe(false)
    expect(launchPlanningChoice(true, true, false)).toBe(true)
    expect(launchPlanningChoice(true, undefined, true)).toBe(true)
  })

  it('starts off for a ready story, the person’s pick and the agent’s ask over that', () => {
    expect(launchPlanningChoice(true, undefined, undefined, false)).toBe(false)
    expect(launchPlanningChoice(true, true, undefined, false)).toBe(true)
    expect(launchPlanningChoice(true, undefined, true, false)).toBe(true)
  })

  it('is nothing while the launch offers none', () => {
    expect(launchPlanningChoice(false, undefined)).toBeUndefined()
    expect(launchPlanningChoice(false, false)).toBeUndefined()
  })
})

describe('launchPlanningAsked', () => {
  it('reads an ask that turned planning off or on, and nothing else', () => {
    expect(launchPlanningAsked({ planning: false })).toBe(false)
    expect(launchPlanningAsked({ planning: 'false' })).toBe(false)
    expect(launchPlanningAsked({ planning: true })).toBe(true)
    expect(launchPlanningAsked({ planning: 'true' })).toBe(true)
    expect(launchPlanningAsked({ planning: 'yes' })).toBeUndefined()
    expect(launchPlanningAsked({})).toBeUndefined()
    expect(launchPlanningAsked(undefined)).toBeUndefined()
  })
})

describe('launchPlanningMetadata', () => {
  it('sends planning: false when the toggle is off, and nothing otherwise', () => {
    expect(launchPlanningMetadata(false)).toEqual({ planning: false })
    expect(launchPlanningMetadata(true)).toEqual({})
    expect(launchPlanningMetadata(undefined)).toEqual({})
  })

  it('sends planning: true when the person turned planning back on over an ask that had it off', () => {
    expect(launchPlanningMetadata(true, false)).toEqual({ planning: true })
    expect(launchPlanningMetadata(false, false)).toEqual({ planning: false })
  })

  it('sends planning: true when the person plans a ready story first', () => {
    expect(launchPlanningMetadata(true, undefined, false)).toEqual({ planning: true })
    expect(launchPlanningMetadata(true, true, false)).toEqual({})
    expect(launchPlanningMetadata(false, undefined, false)).toEqual({ planning: false })
  })
})

describe('launchPlanningLine', () => {
  it('says what the run does, and why a ready story starts at its features', () => {
    expect(launchPlanningLine(true)).toBe(LAUNCH_PLANNING_COPY.on)
    expect(launchPlanningLine(false)).toBe(LAUNCH_PLANNING_COPY.off)
    expect(launchPlanningLine(false, false)).toBe(LAUNCH_PLANNING_COPY.ready)
    expect(launchPlanningLine(true, false)).toBe(LAUNCH_PLANNING_COPY.on)
  })
})
