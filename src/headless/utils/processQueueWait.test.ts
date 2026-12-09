import { describe, expect, it } from 'vitest'

import {
  processQueueWaitHolder,
  processQueueWaitLine,
  processQueueWaitPlace,
  processQueueWaitView,
} from './processQueueWait'

const PROJECT_REASON = 'Waiting for another check run of this project to finish'
const HOST_REASON = 'Waiting for the machine: 2 heavy jobs are running'

describe('processQueueWaitPlace', () => {
  it('calls the first place next in line', () => {
    expect(processQueueWaitPlace(1)).toBe('next in line')
  })

  it('names every later place by its ordinal', () => {
    expect(processQueueWaitPlace(2)).toBe('2nd in line')
    expect(processQueueWaitPlace(3)).toBe('3rd in line')
    expect(processQueueWaitPlace(4)).toBe('4th in line')
    expect(processQueueWaitPlace(11)).toBe('11th in line')
    expect(processQueueWaitPlace(12)).toBe('12th in line')
    expect(processQueueWaitPlace(13)).toBe('13th in line')
    expect(processQueueWaitPlace(21)).toBe('21st in line')
    expect(processQueueWaitPlace(22)).toBe('22nd in line')
    expect(processQueueWaitPlace(23)).toBe('23rd in line')
    expect(processQueueWaitPlace(111)).toBe('111th in line')
    expect(processQueueWaitPlace(101)).toBe('101st in line')
  })

  it('says nothing for a place not told, or one that is no place', () => {
    expect(processQueueWaitPlace(undefined)).toBeUndefined()
    expect(processQueueWaitPlace(0)).toBeUndefined()
    expect(processQueueWaitPlace(-2)).toBeUndefined()
    expect(processQueueWaitPlace(1.5)).toBeUndefined()
    expect(processQueueWaitPlace(Number.NaN)).toBeUndefined()
  })
})

describe('processQueueWaitView', () => {
  it('leads a wait for the machine with the slot, its place, the reason below', () => {
    expect(
      processQueueWaitView(
        { reason: HOST_REASON, since: 10_000, scope: 'host', position: 2 },
        262_000,
      ),
    ).toEqual({
      headline: 'Waiting for a slot',
      place: '2nd in line',
      detail: HOST_REASON,
      waited: '4m 12s',
    })
  })

  it('reads a container held for room on the machine as a wait for a slot', () => {
    const view = processQueueWaitView(
      { reason: 'Waiting for room to start the sandbox', since: 0, scope: 'launch' },
      3_000,
    )
    expect(view.headline).toBe('Waiting for a slot')
    expect(view.place).toBeUndefined()
    expect(view.detail).toBe('Waiting for room to start the sandbox')
  })

  it('reads any wait told its place, with no line named, as a wait for a slot', () => {
    const view = processQueueWaitView({ reason: HOST_REASON, since: 0, position: 1 }, 0)
    expect(view.headline).toBe('Waiting for a slot')
    expect(view.place).toBe('next in line')
  })

  it('keeps a wait behind the project’s own check run led by its reason, with its place', () => {
    expect(
      processQueueWaitView(
        { reason: PROJECT_REASON, since: 0, scope: 'project', position: 1 },
        63_000,
      ),
    ).toEqual({
      headline: PROJECT_REASON,
      place: 'next in line',
      detail: undefined,
      waited: '1m 03s',
    })
  })

  it('keeps a wait with neither line nor place led by its reason', () => {
    const view = processQueueWaitView(
      { reason: 'Waiting: macOS is short of open files', since: 0 },
      0,
    )
    expect(view).toEqual({
      headline: 'Waiting: macOS is short of open files',
      place: undefined,
      detail: undefined,
      waited: '0s',
    })
  })

  it('drops a reason that says no more than the headline', () => {
    expect(
      processQueueWaitView({ reason: 'Waiting for a slot', since: 0, scope: 'host' }, 0).detail,
    ).toBeUndefined()
    expect(
      processQueueWaitView({ reason: '  ', since: 0, scope: 'host' }, 0).detail,
    ).toBeUndefined()
  })

  it('never reads a clock short of the wait’s start as negative', () => {
    expect(
      processQueueWaitView({ reason: HOST_REASON, since: 9_000, scope: 'host' }, 1_000).waited,
    ).toBe('0s')
  })
})

describe('processQueueWaitHolder', () => {
  const owner = { title: 'Fix login', reason: 'Checks', runId: 'r2' }

  it('names the run and step holding the project’s turn, and for how long', () => {
    expect(
      processQueueWaitHolder({ kind: 'check', label: '/work/app', since: 0, owner }, 252_000),
    ).toBe('Held by Fix login · Checks · 4m 12s')
  })

  it('says when the holder itself still waits for a slot', () => {
    expect(
      processQueueWaitHolder(
        { kind: 'check', label: '/work/app', since: 0, owner, waitingForMachine: true },
        3_000,
      ),
    ).toBe('Held by Fix login · Checks · 3s · waiting for a slot')
  })

  it('names the kind of work when no run owns it', () => {
    expect(processQueueWaitHolder({ kind: 'check', label: '/w', since: 0 }, 1_000)).toBe(
      'Held by another check run · 1s',
    )
    expect(processQueueWaitHolder({ kind: 'generator', label: '/w', since: 0 }, 1_000)).toBe(
      'Held by a code generator · 1s',
    )
  })

  it('says nothing when no holder was told', () => {
    expect(processQueueWaitHolder(undefined, 0)).toBeUndefined()
  })
})

describe('processQueueWaitView — who holds the turn', () => {
  it('names the holder of the project’s turn beneath its reason and place', () => {
    const view = processQueueWaitView(
      {
        reason: PROJECT_REASON,
        since: 0,
        scope: 'project',
        position: 2,
        holder: {
          kind: 'check',
          label: '/work/app',
          since: 0,
          owner: { title: 'Fix login', reason: 'Checks' },
        },
      },
      63_000,
    )
    expect(view).toEqual({
      headline: PROJECT_REASON,
      place: '2nd in line',
      detail: undefined,
      holder: 'Held by Fix login · Checks · 1m 03s',
      waited: '1m 03s',
    })
  })
})

describe('processQueueWaitLine', () => {
  it('says the slot, the place and the time for a wait for the machine', () => {
    expect(
      processQueueWaitLine(
        { reason: HOST_REASON, since: 0, scope: 'host', position: 2 },
        252_000,
        60,
      ),
    ).toBe('Waiting for a slot · 2nd in line · 4m 12s')
  })

  it('leaves the place out when none was told', () => {
    expect(
      processQueueWaitLine({ reason: HOST_REASON, since: 0, scope: 'host' }, 252_000, 60),
    ).toBe('Waiting for a slot · 4m 12s')
  })

  it('cuts a long reason short first, so the place and time always show', () => {
    const line = processQueueWaitLine(
      { reason: PROJECT_REASON, since: 0, scope: 'project', position: 1 },
      63_000,
      60,
    )
    expect(line).toBe('Waiting for another check run of… · next in line · 1m 03s')
    expect(line.length).toBeLessThanOrEqual(60)
  })

  it('says the headline and place alone without a clock', () => {
    expect(
      processQueueWaitLine(
        { reason: HOST_REASON, since: 0, scope: 'host', position: 3 },
        undefined,
        60,
      ),
    ).toBe('Waiting for a slot · 3rd in line')
    expect(processQueueWaitLine({ reason: PROJECT_REASON, since: 0 }, undefined, 60)).toBe(
      PROJECT_REASON,
    )
  })
})
