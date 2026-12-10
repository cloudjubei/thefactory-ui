import { describe, expect, it } from 'vitest'
import type { ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'
import {
  launchSupervisorAsked,
  launchSupervisorChoice,
  launchSupervisorMetadata,
  runSupervisorOn,
  runSupervisorView,
  withRunSupervisor,
} from './runSupervisor'
import { RUN_SUPERVISOR_COPY } from './runSupervisorConstants'

describe('runSupervisorOn', () => {
  it('is on unless the run was switched off', () => {
    expect(runSupervisorOn({})).toBe(true)
    expect(runSupervisorOn(undefined)).toBe(true)
    expect(runSupervisorOn({ supervisorOff: { at: 1 } })).toBe(false)
  })
})

describe('runSupervisorView', () => {
  it('names the switch and says what each side means', () => {
    expect(runSupervisorView(true)).toEqual({
      on: true,
      label: RUN_SUPERVISOR_COPY.on,
      hint: RUN_SUPERVISOR_COPY.hintOn,
    })
    expect(runSupervisorView(false)).toEqual({
      on: false,
      label: RUN_SUPERVISOR_COPY.off,
      hint: RUN_SUPERVISOR_COPY.hintOff,
    })
    expect(RUN_SUPERVISOR_COPY.hintOff).toBe('Off: the supervisor leaves this run to you')
  })
})

describe('withRunSupervisor', () => {
  const run = { id: 'r', updatedAt: 5 } as ProcessRun

  it('switches the run off at once, keeping the time it was switched', () => {
    expect(withRunSupervisor(run, false, 9)).toEqual({
      id: 'r',
      updatedAt: 5,
      supervisorOff: { at: 9 },
    })
  })

  it('switches it on again, and leaves a run already so as it is', () => {
    const off = { ...run, supervisorOff: { at: 2 } }
    expect(withRunSupervisor(off, true, 9)).toEqual(run)
    expect(withRunSupervisor(off, false, 9)).toBe(off)
    expect(withRunSupervisor(run, true, 9)).toBe(run)
  })

  it('switches a group run the same way, its legs untouched', () => {
    const group = { id: 'g', legs: [{ id: 'be' }] } as unknown as ProcessGroupRun
    const off = withRunSupervisor(group, false, 4)
    expect(off).toEqual({ id: 'g', legs: [{ id: 'be' }], supervisorOff: { at: 4 } })
    expect(off.legs).toBe(group.legs)
    expect(withRunSupervisor(off, true, 6)).toEqual(group)
  })
})

describe('launchSupervisorAsked', () => {
  it('reads an agent’s launch that asked for it off, as a flag or its word', () => {
    expect(launchSupervisorAsked({ supervisor: false })).toBe(false)
    expect(launchSupervisorAsked({ supervisor: 'false' })).toBe(false)
  })

  it('reads nothing else', () => {
    expect(launchSupervisorAsked({ supervisor: true })).toBeUndefined()
    expect(launchSupervisorAsked({})).toBeUndefined()
    expect(launchSupervisorAsked(null)).toBeUndefined()
  })
})

describe('launchSupervisorChoice', () => {
  it('starts on, as the agent asked when it did, and keeps the person’s pick over both', () => {
    expect(launchSupervisorChoice(undefined, undefined)).toBe(true)
    expect(launchSupervisorChoice(undefined, false)).toBe(false)
    expect(launchSupervisorChoice(true, false)).toBe(true)
    expect(launchSupervisorChoice(false, undefined)).toBe(false)
  })
})

describe('launchSupervisorMetadata', () => {
  it('carries the switch only when it is off', () => {
    expect(launchSupervisorMetadata(false)).toEqual({ supervisor: false })
    expect(launchSupervisorMetadata(true)).toEqual({})
  })

  it('carries it on when the person switched it back on over an agent’s ask that had it off', () => {
    expect(launchSupervisorMetadata(true, false)).toEqual({ supervisor: true })
    expect(launchSupervisorMetadata(false, false)).toEqual({ supervisor: false })
  })
})
