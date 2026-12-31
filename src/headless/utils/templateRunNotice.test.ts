import type { ProcessPark, ProcessRun } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import { finishedRunsSince, runStopMoment, templateRunNotification } from './templateRunNotice'

const run = (over: Partial<ProcessRun> = {}): ProcessRun =>
  ({
    id: 'r1',
    projectId: 'recipe-box',
    status: 'running',
    ledger: [],
    plan: { steps: [], loops: [] },
    ...over,
  }) as unknown as ProcessRun

const parked = (reason: ProcessPark['reason']) =>
  run({ status: 'parked', park: { reason, message: '', parkedAt: 1 } })

describe('runStopMoment', () => {
  it('tells a question from a stop', () => {
    for (const reason of ['gate', 'step-waiting', 'questions-spent'] as const) {
      expect(runStopMoment(parked(reason))).toBe('needs-you')
    }
    for (const reason of ['step-errored', 'spend-limit', 'integration-failed'] as const) {
      expect(runStopMoment(parked(reason))).toBe('stopped')
    }
    expect(runStopMoment(run({ status: 'failed' }))).toBe('stopped')
    expect(runStopMoment(run())).toBe('needs-you')
  })
})

describe('templateRunNotification', () => {
  it('speaks of the project and opens its App', () => {
    const project = { id: 'recipe-box', title: 'Recipe box' }
    expect(templateRunNotification('r1', 'needs-you', project)).toEqual({
      title: 'Needs you',
      body: 'Recipe box needs an answer. Opens the app.',
      tag: 'run-needs-you:r1',
      open: { projectId: 'recipe-box', tab: 'app' },
    })
    expect(templateRunNotification('r1', 'finished', project).body).toBe(
      'Recipe box is ready. Opens the app.',
    )
    expect(templateRunNotification('r1', 'stopped', project).title).toBe('It stopped')
  })
})

describe('finishedRunsSince', () => {
  it('tells a run once, when it finishes after the first look', () => {
    const old = run({ id: 'old', status: 'succeeded' })
    const first = finishedRunsSince([old, run()], undefined)
    expect(first.arrived).toEqual([])
    const done = run({ status: 'succeeded' })
    const second = finishedRunsSince([old, done], first.marks)
    expect(second.arrived).toEqual([done])
    expect(finishedRunsSince([old, done], second.marks).arrived).toEqual([])
  })

  it('leaves out a nested run and one that did not end well', () => {
    const none: ReadonlySet<string> = new Set()
    expect(
      finishedRunsSince(
        [run({ status: 'succeeded', parentRunId: 'top' }), run({ id: 'r2', status: 'cancelled' })],
        none,
      ).arrived,
    ).toEqual([])
  })
})
