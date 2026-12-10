import { describe, expect, it } from 'vitest'
import type { ProcessManagerReleasedHold, ProcessRun } from 'thefactory-tools/types'

import { processRunAcceptRequest } from './processRunAcceptRequest'

const PARKED_AT = 500

const released = (over: Partial<ProcessManagerReleasedHold> = {}): ProcessManagerReleasedHold => ({
  runId: 'r',
  parkedAt: PARKED_AT,
  dependsOn: { kind: 'feature-request', requestId: 'fr-1', projectId: 'backend' },
  resume: 'retry',
  stuck: 'with-person',
  releasedAt: PARKED_AT + 10,
  ...over,
})

const run = (
  over: Partial<ProcessRun> = {},
): Pick<ProcessRun, 'id' | 'status' | 'park' | 'manager'> => ({
  id: 'r',
  status: 'parked',
  park: { reason: 'step-failed', message: 'Stopped.', parkedAt: PARKED_AT },
  manager: { releasedHold: released() } as ProcessRun['manager'],
  ...over,
})

describe('processRunAcceptRequest', () => {
  it('names the request a let-go hold waited on a person to accept, and its project', () => {
    expect(processRunAcceptRequest(run())).toEqual({ requestId: 'fr-1', projectId: 'backend' })
  })

  it('names the request without a project when the hold did not record one', () => {
    const manager = {
      releasedHold: released({ dependsOn: { kind: 'feature-request', requestId: 'fr-2' } }),
    } as ProcessRun['manager']
    expect(processRunAcceptRequest(run({ manager }))).toEqual({ requestId: 'fr-2' })
  })

  it('follows a stop held on a nested run by the nested run’s id', () => {
    const manager = {
      releasedHold: released({ runId: 'leg', parkedAt: 77 }),
    } as ProcessRun['manager']
    const nested = run({
      manager,
      park: { reason: 'step-failed', message: 'Stopped.', parkedAt: PARKED_AT, childRunId: 'leg' },
    })
    expect(processRunAcceptRequest(nested)?.requestId).toBe('fr-1')
  })

  it('is nothing for a stop held on another nested run than the one it stopped on', () => {
    const manager = {
      releasedHold: released({ runId: 'leg', parkedAt: 77 }),
    } as ProcessRun['manager']
    const otherLeg = run({
      manager,
      park: {
        reason: 'step-failed',
        message: 'Stopped.',
        parkedAt: PARKED_AT,
        childRunId: 'other-leg',
      },
    })
    expect(processRunAcceptRequest(otherLeg)).toBeUndefined()
  })

  it('is nothing once the run stopped anew, or is no longer stopped', () => {
    expect(
      processRunAcceptRequest(
        run({ park: { reason: 'step-failed', message: 'Again.', parkedAt: PARKED_AT + 1 } }),
      ),
    ).toBeUndefined()
    expect(processRunAcceptRequest(run({ status: 'running' }))).toBeUndefined()
    expect(processRunAcceptRequest(run({ park: undefined }))).toBeUndefined()
  })

  it('names the request of a hold refused before it began, as the run remembers it for its stop', () => {
    const refusedOnRoot = {
      releasedHold: released({
        dependsOn: { kind: 'feature-request', requestId: 'fr-9', projectId: 'ui' },
        resume: 'update-base',
        releasedAt: PARKED_AT,
      }),
    } as ProcessRun['manager']
    expect(
      processRunAcceptRequest(
        run({
          manager: refusedOnRoot,
          park: { reason: 'step-errored', message: 'Checks errored.', parkedAt: PARKED_AT },
        }),
      ),
    ).toEqual({ requestId: 'fr-9', projectId: 'ui' })
    const refusedOnLeg = {
      releasedHold: released({
        runId: 'leg',
        parkedAt: 77,
        dependsOn: { kind: 'feature-request', requestId: 'fr-9' },
        resume: 'retry',
        releasedAt: 77,
      }),
    } as ProcessRun['manager']
    expect(
      processRunAcceptRequest(
        run({
          manager: refusedOnLeg,
          park: {
            reason: 'step-failed',
            message: 'Stopped.',
            parkedAt: PARKED_AT,
            childRunId: 'leg',
          },
        }),
      ),
    ).toEqual({ requestId: 'fr-9' })
  })

  it('is nothing for a let-go hold on anything but a request waiting on a person', () => {
    const onRun = { releasedHold: released({ dependsOn: { kind: 'run', runId: 'other' } }) }
    const loop = { releasedHold: released({ stuck: 'waits-on-holder' }) }
    const otherRun = { releasedHold: released({ runId: 'someone-else' }) }
    for (const manager of [onRun, loop, otherRun, {}, undefined]) {
      expect(
        processRunAcceptRequest(run({ manager: manager as ProcessRun['manager'] })),
      ).toBeUndefined()
    }
  })
})
