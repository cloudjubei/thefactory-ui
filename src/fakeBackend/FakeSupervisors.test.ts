import { describe, expect, it } from 'vitest'

import { FakeSupervisors } from './FakeSupervisors'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'
import {
  FAKE_SUPERVISOR_ACTIONS,
  FAKE_SUPERVISOR_FALLBACK,
  FAKE_SUPERVISOR_FULL_AUTO_ID,
  FAKE_SUPERVISOR_STOPS,
} from './fixtures/supervisor'

const PROJECT = { kind: 'project', projectId: FAKE_PROJECT_ID } as const
const GROUP = { kind: 'group', groupId: FAKE_GROUP_ID } as const
const OVERSEER = { kind: 'overseer' } as const
const MODEL = { runner: 'cli', cli: 'codex', model: 'gpt-5' } as const

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

describe('FakeSupervisors', () => {
  it('reads each scope’s supervisor on, with four things it did, and no fallback off the Overseer', () => {
    const record = new FakeSupervisors().read(PROJECT, refuse)
    expect(record).toEqual({
      scope: PROJECT,
      enabled: true,
      agent: true,
      actions: FAKE_SUPERVISOR_ACTIONS,
    })
    expect(record.actions.map((a) => a.kind)).toEqual([
      'answered',
      'started',
      'agent-asked',
      'full-auto',
    ])
  })

  it('undoes a full-auto answer once, in a project or a group, and refuses anything else', () => {
    const supervisors = new FakeSupervisors()
    const id = FAKE_SUPERVISOR_FULL_AUTO_ID
    const undone = supervisors.undo(GROUP, id, refuse)
    expect(undone.actions.find((a) => a.id === id)?.undoneAt).toEqual(expect.any(Number))
    expect(supervisors.read(PROJECT, refuse).actions.find((a) => a.id === id)?.undoneAt).toBe(
      undone.actions.find((a) => a.id === id)?.undoneAt,
    )
    expect(() => supervisors.undo(PROJECT, id, refuse)).toThrow(/^400 /)
    expect(() => supervisors.undo(PROJECT, 'fake-act-retry', refuse)).toThrow(/^400 /)
    expect(() => supervisors.undo(PROJECT, 'nothing', refuse)).toThrow(/^404 /)
    expect(() => supervisors.undo(OVERSEER, id, refuse)).toThrow(/^404 /)
  })

  it('reads the Overseer’s with its fallback model', () => {
    expect(new FakeSupervisors().read(OVERSEER, refuse).fallbackModel).toEqual(
      FAKE_SUPERVISOR_FALLBACK,
    )
  })

  it('switches a scope off and its agent model, kept across reads, without the other scopes', () => {
    const supervisors = new FakeSupervisors()
    expect(
      supervisors.set(GROUP, { enabled: false, agent: false, agentModel: MODEL }, refuse),
    ).toMatchObject({
      enabled: false,
      agent: false,
      agentModel: MODEL,
    })
    expect(supervisors.read(GROUP, refuse)).toMatchObject({ enabled: false, agentModel: MODEL })
    expect(supervisors.set(GROUP, { enabled: true }, refuse)).toMatchObject({
      enabled: true,
      agent: false,
      agentModel: MODEL,
    })
    expect(supervisors.set(GROUP, { agentModel: null }, refuse).agentModel).toBeUndefined()
    expect(supervisors.read(PROJECT, refuse).enabled).toBe(true)
  })

  it('sets and clears the Overseer’s fallback model, and ignores one sent elsewhere', () => {
    const supervisors = new FakeSupervisors()
    expect(supervisors.set(OVERSEER, { fallbackModel: MODEL }, refuse).fallbackModel).toEqual(MODEL)
    expect(supervisors.set(OVERSEER, { fallbackModel: null }, refuse).fallbackModel).toBeUndefined()
    expect(supervisors.set(PROJECT, { fallbackModel: MODEL }, refuse).fallbackModel).toBeUndefined()
    expect(supervisors.read(OVERSEER, refuse).fallbackModel).toBeUndefined()
  })

  it('lists both stops on the group and the Overseer, each with an answer recommended, and none on a project without one', () => {
    const supervisors = new FakeSupervisors()
    for (const scope of [GROUP, OVERSEER]) {
      const { stops } = supervisors.stops(scope, refuse)
      expect(stops).toEqual(FAKE_SUPERVISOR_STOPS)
      expect(stops.every((s) => s.forPerson?.recommended && !s.managerHandling)).toBe(true)
    }
    expect(supervisors.stops(PROJECT, refuse).stops).toEqual([])
    expect(
      supervisors.stops({ kind: 'project', projectId: 'thefactory-overseer-web' }, refuse).stops,
    ).toHaveLength(1)
  })

  it('takes a stop away once its run is resumed, and answers the run', () => {
    const supervisors = new FakeSupervisors()
    const runId = FAKE_SUPERVISOR_STOPS[0]!.runId
    expect(supervisors.resume(runId, refuse).id).toBe(runId)
    expect(supervisors.stops(OVERSEER, refuse).stops.map((s) => s.runId)).not.toContain(runId)
    expect(() => supervisors.resume('nope', refuse)).toThrow("404 No fake run 'nope'.")
  })

  it('refuses a scope it does not hold', () => {
    const supervisors = new FakeSupervisors()
    const nope = { kind: 'project', projectId: 'nope' } as const
    expect(() => supervisors.read(nope, refuse)).toThrow('404 Project nope not found.')
    expect(() => supervisors.set(nope, { enabled: false }, refuse)).toThrow(/^404 /)
    expect(() => supervisors.stops({ kind: 'group', groupId: 'nope' }, refuse)).toThrow(
      '404 Group nope not found.',
    )
  })

  it('keeps each instance’s switches and stops to itself', () => {
    const one = new FakeSupervisors()
    one.set(PROJECT, { enabled: false }, refuse)
    one.resume(FAKE_SUPERVISOR_STOPS[0]!.runId, refuse)
    const other = new FakeSupervisors()
    expect(other.read(PROJECT, refuse).enabled).toBe(true)
    expect(other.stops(OVERSEER, refuse).stops).toHaveLength(2)
  })
})
