import type { ProcessGroupDemoLegView, ProcessGroupDemoView } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import {
  groupSignOffDemoAsked,
  groupSignOffDemoDraft,
  groupSignOffDemoRebuilding,
  groupSignOffDemoScreen,
  groupSignOffDemoStopped,
} from './groupSignOffDemo'
import { GROUP_SIGN_OFF_DEMO_TEXT as TEXT } from './groupSignOffDemoConstants'

const repos = [
  { legId: 'be', name: 'compass-be' },
  { legId: 'web', name: 'compass-web-user' },
]

const leg = (
  legId: string,
  status: ProcessGroupDemoLegView['status'],
  over: Partial<ProcessGroupDemoLegView> = {},
): ProcessGroupDemoLegView => ({ legId, projectId: `p-${legId}`, status, ...over })

const demo = (
  state: ProcessGroupDemoView['state'],
  legs: ProcessGroupDemoLegView[],
): ProcessGroupDemoView => ({
  groupRunId: 'g1',
  branch: 'demo/znr-856-seed',
  note: 'Seed 3 weeks',
  by: 'person',
  startedAt: 100,
  state,
  legs,
})

const at = (view: ProcessGroupDemoView | undefined, canBuild = true, editing = false) =>
  groupSignOffDemoScreen(
    {
      data: { canBuild, ...(view ? { demo: view } : {}) },
      editing,
      draft: groupSignOffDemoDraft(repos, editing ? view : undefined),
    },
    repos,
  )

describe('groupSignOffDemoScreen', () => {
  it('shows nothing before it is read, or with no demo and none to ask for', () => {
    expect(
      groupSignOffDemoScreen(
        { data: undefined, editing: false, draft: { note: '', legIds: [] } },
        repos,
      ),
    ).toBeUndefined()
    expect(at(undefined, false)).toBeUndefined()
  })

  it('asks with every repo ticked, sending once there is a note', () => {
    const screen = at(undefined)!
    expect(screen).toMatchObject({ phase: 'ask', note: '', canSend: false, canCancel: false })
    expect(screen.repos).toEqual([
      { legId: 'be', name: 'compass-be', ticked: true },
      { legId: 'web', name: 'compass-web-user', ticked: true },
    ])
    const written = groupSignOffDemoScreen(
      { data: { canBuild: true }, editing: false, draft: { note: 'Seed', legIds: ['web'] } },
      repos,
    )!
    expect(written.canSend).toBe(true)
    expect(written.repos.map((r) => r.ticked)).toEqual([false, true])
    const none = groupSignOffDemoScreen(
      { data: { canBuild: true }, editing: false, draft: { note: 'Seed', legIds: [] } },
      repos,
    )!
    expect(none.canSend).toBe(false)
  })

  it('shows each repo building or waiting for the repos it builds on, by name', () => {
    const screen = at(
      demo('building', [
        leg('be', 'building', { adds: 'POST /dev/seed' }),
        leg('web', 'waiting', { waitsFor: ['p-be'] }),
      ]),
    )!
    expect(screen.phase).toBe('building')
    expect(screen.startedAt).toBe(100)
    expect(screen.rows).toEqual([
      {
        legId: 'be',
        name: 'compass-be',
        badge: { label: TEXT.status.building, tone: 'running' },
        line: 'demo/znr-856-seed · POST /dev/seed',
      },
      {
        legId: 'web',
        name: 'compass-web-user',
        badge: { label: TEXT.status.waitsFor('compass-be'), tone: 'queued' },
        line: 'demo/znr-856-seed',
      },
    ])
    expect(screen.checkout).toBeUndefined()
  })

  it('is ready with the checkout to copy, each repo’s how-to and what passed on both', () => {
    const screen = at(
      demo('ready', [
        leg('be', 'ready', { howTo: 'Call it once', checks: ['Typecheck', 'Build'] }),
        leg('web', 'ready', { howTo: 'Simulations → Seed', checks: ['Typecheck'] }),
      ]),
    )!
    expect(screen.phase).toBe('ready')
    expect(screen.checkout).toBe('git checkout demo/znr-856-seed')
    expect(screen.howTo).toEqual([
      'compass-be: Call it once',
      'compass-web-user: Simulations → Seed',
    ])
    expect(screen.checksLine).toBe('Typecheck and Build pass on both.')
  })

  it('says nothing passed when no checks ran, and names all past two repos or none for one', () => {
    expect(at(demo('ready', [leg('be', 'ready')]))!.checksLine).toBeUndefined()
    expect(TEXT.checksPass('Build', 1)).toBe('Build pass.')
    expect(TEXT.checksPass('Build', 3)).toBe('Build pass on all.')
  })

  it('is out of date once a pull request moved, failed with each error, and a stop shows as failed', () => {
    const stale = at(demo('stale', [leg('be', 'stale'), leg('web', 'ready')]))!
    expect(stale.phase).toBe('stale')
    expect(stale.rows[0]!.badge).toEqual({ label: TEXT.status.stale, tone: 'review' })
    expect(stale.checkout).toBeUndefined()
    const failed = at(demo('failed', [leg('be', 'failed', { error: 'Typecheck: 1 error' })]))!
    expect(failed.phase).toBe('failed')
    expect(failed.rows[0]).toMatchObject({ error: 'Typecheck: 1 error' })
    const stopped = at(demo('stopped', [leg('be', 'stopped')]))!
    expect(stopped.phase).toBe('failed')
    expect(stopped.rows[0]!.badge.label).toBe(TEXT.status.stopped)
  })

  it('opens the ask over a demo there is, written as it was, and names an unknown repo by its project', () => {
    const view = demo('ready', [leg('be', 'ready'), leg('gone', 'ready')])
    const screen = at(view, true, true)!
    expect(screen).toMatchObject({ phase: 'ask', note: 'Seed 3 weeks', canCancel: true })
    expect(screen.repos.map((r) => r.ticked)).toEqual([true, false])
    expect(at(view)!.rows[1]!.name).toBe('p-gone')
  })
})

describe('what an action shows at once', () => {
  it('asks: every chosen repo waiting', () => {
    expect(groupSignOffDemoAsked({ note: ' Seed ', legIds: ['web'] }, repos, 'g1', 7)).toEqual({
      groupRunId: 'g1',
      branch: '',
      note: 'Seed',
      by: 'person',
      startedAt: 7,
      state: 'building',
      legs: [{ legId: 'web', projectId: 'web', status: 'waiting' }],
    })
  })

  it('rebuilds what is not ready, and stops what builds or waits', () => {
    const view = demo('stale', [
      leg('be', 'ready', { tip: 't' }),
      leg('web', 'stale', { tip: 'u', error: 'x' }),
    ])
    expect(groupSignOffDemoRebuilding(view, 9)).toMatchObject({
      state: 'building',
      startedAt: 9,
      legs: [
        leg('be', 'ready', { tip: 't' }),
        { legId: 'web', projectId: 'p-web', status: 'waiting' },
      ],
    })
    const building = demo('building', [
      leg('be', 'building'),
      leg('web', 'waiting'),
      leg('x', 'ready'),
    ])
    expect(groupSignOffDemoStopped(building).legs.map((l) => l.status)).toEqual([
      'stopped',
      'stopped',
      'ready',
    ])
    expect(groupSignOffDemoStopped(building).state).toBe('stopped')
  })
})
