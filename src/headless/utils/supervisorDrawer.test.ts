import { describe, expect, it } from 'vitest'
import type { ScopeCauseAsk } from './supervisorCauseAskTypes'
import type { WorkQueueEntry, WorkQueueRead } from 'thefactory-tools/types'

import {
  queueChipView,
  supervisorButtonView,
  supervisorDrawerOnQueue,
  supervisorDrawerShown,
  supervisorDrawerTabs,
  supervisorDrawerToggled,
  supervisorSlotMeter,
} from './supervisorDrawer'
import { supervisorPanelView } from './supervisorPanel'
import type { ScopeStop, SupervisorRecord } from './supervisorPanelTypes'
import { workQueueView } from './workQueue'

const story = (storyId: string): WorkQueueEntry => ({ kind: 'story', projectId: 'p', storyId })
const groupStory = (groupStoryId: string): WorkQueueEntry => ({
  kind: 'groupStory',
  groupId: 'g',
  groupStoryId,
})

const read = (entries: WorkQueueEntry[], states: WorkQueueRead['states'] = {}): WorkQueueRead => ({
  scope: { kind: 'project', projectId: 'p' },
  entries,
  states,
  titles: {},
  wheres: {},
  candidates: [],
})

const record = (enabled: boolean): SupervisorRecord => ({
  scope: { kind: 'project', projectId: 'p' },
  enabled,
  actions: [],
})

const stop = (runId: string): ScopeStop =>
  ({
    runId,
    rootRunId: runId,
    parkedAt: 1,
    reason: 'gate',
    stepName: 'Sign-off',
    signature: 's',
    managerHandling: false,
    scope: { kind: 'project', projectId: 'p' },
    projectId: 'p',
    title: runId,
    forPerson: {
      question: 'Approve?',
      recommended: { choice: 'approve', label: 'Approve' },
      options: [{ choice: 'approve', label: 'Approve' }],
    },
    asks: [],
    manager: { on: true, handling: false, escalated: false },
  }) as unknown as ScopeStop

const SLOTS = { slots: { cap: 10, working: 7, waiting: [] } }

describe('supervisorButtonView', () => {
  it('reads on with the slots in use and the asks waiting', () => {
    const view = supervisorButtonView(
      supervisorPanelView(record(true), [stop('r1'), stop('r2')]),
      workQueueView(read([]), SLOTS),
    )
    expect(view).toEqual({ on: true, slots: '7/10', asks: 2, label: 'Supervisor, on, 2 asks' })
  })

  it('reads Off in place of the slots while off, and names one ask', () => {
    const view = supervisorButtonView(
      supervisorPanelView(record(false), [stop('r1')]),
      workQueueView(read([]), SLOTS),
    )
    expect(view).toEqual({ on: false, slots: 'Off', asks: 1, label: 'Supervisor, off, 1 ask' })
  })

  it('shows no slots while on before they are read, and off before the supervisor is', () => {
    expect(supervisorButtonView(supervisorPanelView(record(true), []), undefined)).toEqual({
      on: true,
      asks: 0,
      label: 'Supervisor, on',
    })
    expect(supervisorButtonView(undefined, workQueueView(read([]), SLOTS))).toEqual({
      on: false,
      asks: 0,
      label: 'Supervisor, off',
    })
  })
})

describe('supervisorSlotMeter', () => {
  it('fills a cell for each working run, one cell per slot', () => {
    expect(supervisorSlotMeter({ working: 3, cap: 5 })).toEqual([true, true, true, false, false])
  })

  it('fills no more cells than there are slots', () => {
    expect(supervisorSlotMeter({ working: 4, cap: 2 })).toEqual([true, true])
  })
})

describe('supervisorDrawerTabs', () => {
  it('counts the asks and the queue, and leaves what it did uncounted', () => {
    const tabs = supervisorDrawerTabs(
      supervisorPanelView(record(true), [stop('r1')]),
      workQueueView(read([story('a'), story('b')])),
    )
    expect(tabs).toEqual([
      { id: 'asks', label: 'Asks', count: 1 },
      { id: 'queue', label: 'Queue', count: 2 },
      { id: 'actions', label: 'What it did' },
    ])
  })

  it('counts a cause asked as one card as one ask, its runs not again', () => {
    const cause = {
      key: 'k',
      kind: 'missing-login',
      detail: 'No login',
      projectId: 'p',
      leadRunId: 'r1',
      leadRootRunId: 'r1',
      runIds: ['r1', 'r2', 'r3'],
      spentUsd: 0,
      answers: [{ choice: 'retry', label: 'Try again' }],
    } as ScopeCauseAsk
    const view = supervisorPanelView(
      record(true),
      [stop('r1'), stop('r2'), stop('r3'), stop('r4')],
      {},
      [cause],
    )
    expect(supervisorDrawerTabs(view, undefined)[0]).toMatchObject({ id: 'asks', count: 2 })
    expect(supervisorButtonView(view, undefined).asks).toBe(2)
  })

  it('adds Memory last with its entry count when the drawer has the scope’s memory', () => {
    const tabs = supervisorDrawerTabs(undefined, undefined, { count: 9 })
    expect(tabs.map((t) => [t.id, t.label, t.count])).toEqual([
      ['asks', 'Asks', 0],
      ['queue', 'Queue', 0],
      ['actions', 'What it did', undefined],
      ['memory', 'Memory', 9],
    ])
    expect(supervisorDrawerTabs(undefined, undefined, {}).at(-1)).toEqual({
      id: 'memory',
      label: 'Memory',
      count: 0,
    })
  })

  it('counts nothing before either is read', () => {
    expect(supervisorDrawerTabs(undefined, undefined).map((t) => t.count)).toEqual([
      0,
      0,
      undefined,
    ])
  })
})

describe('queueChipView', () => {
  const view = workQueueView(
    read([story('a'), groupStory('b'), story('c')], {
      'story:p/a': { ready: true },
      'groupStory:g/b': { waitingOn: ['Login'] },
      'story:p/c': { running: true },
    }),
    SLOTS,
  )

  it('names a queued entry’s place, toned and titled by its state', () => {
    expect(queueChipView(view, story('a'), true)).toEqual({
      kind: 'queued',
      key: 'story:p/a',
      label: 'Queue #1',
      tone: 'review',
      title: 'Next · open the queue',
    })
    expect(queueChipView(view, groupStory('b'), true)).toMatchObject({
      label: 'Queue #2',
      tone: 'on_hold',
      title: 'Waiting on blockers · open the queue',
    })
  })

  it('shows a queued entry even when its work is running', () => {
    expect(queueChipView(view, story('c'), false)).toMatchObject({
      label: 'Queue #3',
      tone: 'running',
    })
  })

  it('finds the entry by its work, whatever it says of planning', () => {
    expect(queueChipView(view, { ...story('a'), planning: false }, true)).toMatchObject({
      key: 'story:p/a',
    })
  })

  it('offers adding work that is not queued and could start', () => {
    expect(queueChipView(view, story('d'), true)).toEqual({
      kind: 'add',
      label: '+ Queue',
      title: 'Add to the queue',
    })
  })

  it('shows nothing for work done or running that is not queued, or before the queue is read', () => {
    expect(queueChipView(view, story('d'), false)).toBeUndefined()
    expect(queueChipView(undefined, story('a'), true)).toBeUndefined()
  })
})

describe('supervisorDrawerToggled', () => {
  it('opens a closed drawer on Asks', () => {
    expect(supervisorDrawerToggled({ open: false })).toEqual({ open: true })
  })

  it('closes an open drawer, forgetting its tab and outlined entry', () => {
    expect(
      supervisorDrawerToggled({ open: true, tab: 'queue', highlightKey: 'story:p/a' }),
    ).toEqual({ open: false })
  })
})

describe('supervisorDrawerOnQueue', () => {
  it('opens the drawer on Queue with the entry outlined', () => {
    expect(supervisorDrawerOnQueue('story:p/a')).toEqual({
      open: true,
      tab: 'queue',
      highlightKey: 'story:p/a',
    })
  })
})

describe('supervisorDrawerShown', () => {
  const opened = { open: true, tab: 'queue', highlightKey: 'story:p/a' } as const

  it('shows the drawer as held for the scope it was opened for', () => {
    expect(supervisorDrawerShown({ scopeKey: 'p', state: opened }, 'p')).toEqual(opened)
    expect(supervisorDrawerShown({ state: opened }, undefined)).toEqual(opened)
  })

  it('shows it closed for any other scope', () => {
    expect(supervisorDrawerShown({ scopeKey: 'p', state: opened }, 'q')).toEqual({ open: false })
    expect(supervisorDrawerShown({ scopeKey: 'p', state: opened }, undefined)).toEqual({
      open: false,
    })
    expect(supervisorDrawerShown({ state: opened }, 'p')).toEqual({ open: false })
  })

  it('shows a closed drawer closed', () => {
    expect(supervisorDrawerShown({ scopeKey: 'p', state: { open: false } }, 'p')).toEqual({
      open: false,
    })
  })
})
