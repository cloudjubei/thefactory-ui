import { describe, expect, it } from 'vitest'
import type { GetProcessRunSlotsResponse } from '../api/generated/types.gen'

import { RUN_SLOTS_POLL_MS } from './runSlotsConstants'
import {
  runSlotsChipText,
  runSlotsChipView,
  runSlotsPanelView,
  stripRunSlotWaitParenthetical,
} from './runSlots'

type Row = GetProcessRunSlotsResponse['waiting'][number]

const project = (
  runId: string,
  position: number,
  title = runId,
  projectId = 'thefactory-ui',
): Row => ({
  runId,
  scope: { kind: 'project', projectId },
  projectId,
  title,
  position,
})

const group = (runId: string, position: number, title: string, groupId = 'shop'): Row => ({
  runId,
  scope: { kind: 'group', groupId },
  title,
  position,
})

const slots = (over: Partial<GetProcessRunSlotsResponse> = {}): GetProcessRunSlotsResponse => ({
  cap: 10,
  working: 7,
  waiting: [],
  planningWaiting: [],
  ...over,
})

describe('runSlotsChipView', () => {
  it('shows working/cap unclamped when working exceeds the cap', () => {
    const view = runSlotsChipView(slots({ working: 11 }), 'parked')
    expect(view.count).toBe('11/10')
    expect(view.label).toBe('11/10')
    expect(view.place).toBeUndefined()
  })

  it('appends a place only while this run is in the run-slot line', () => {
    const body = slots({
      waiting: [project('ahead', 1, 'Ahead'), project('this', 2, 'This run')],
    })
    expect(runSlotsChipView(body, 'this')).toMatchObject({
      label: '7/10 · 2nd in line',
      place: '2nd in line',
      planning: false,
    })
    expect(runSlotsChipView(body, 'ahead').place).toBe('next in line')
    expect(runSlotsChipView(body, 'gone').place).toBeUndefined()
    expect(runSlotsChipView(body, 'gone').label).toBe('7/10')
  })

  it('labels a planning place apart from a run-slot place', () => {
    const body = slots({
      waiting: [project('ahead', 1, 'Ahead')],
      planningWaiting: [project('this', 1, 'Planning this')],
    })
    expect(runSlotsChipView(body, 'this')).toMatchObject({
      label: '7/10 · planning, next in line',
      place: 'planning, next in line',
      planning: true,
    })
    expect(runSlotsChipView(body, 'ahead').planning).toBe(false)
  })

  it('does not count a parked run that is in neither list, and does not add the waiting line to working', () => {
    const body = slots({
      working: 7,
      waiting: [project('other', 1, 'Other'), project('another', 2, 'Another')],
      planningWaiting: [project('plan', 1, 'Plan')],
    })
    const view = runSlotsChipView(body, 'parked-for-a-person')
    expect(view.label).toBe('7/10')
    expect(view.place).toBeUndefined()
    expect(view.count).toBe('7/10')
  })
})

describe('runSlotsChipText', () => {
  it('invents no count while loading or after a failed first read', () => {
    expect(runSlotsChipText(undefined, { loading: true })).toEqual({
      text: 'Run slots',
      name: 'Run slots, loading',
    })
    expect(runSlotsChipText(undefined, { loading: false }).text).toBe('Run slots')
    expect(runSlotsChipText(undefined, { loading: false }).text).not.toMatch(/\d+\//)
  })
})

describe('runSlotsPanelView', () => {
  it('lists waiting in position order, then planning, and highlights this run', () => {
    const waiting = [
      project('third', 3, 'Third'),
      project('first', 1, 'First'),
      project('this', 2, 'This'),
    ]
    const planning = [
      project('plan-b', 2, 'Plan B', 'thefactory-backend'),
      group('plan-a', 1, 'Plan A', 'shop'),
    ]
    const view = runSlotsPanelView(slots({ waiting, planningWaiting: planning }), 'this')
    expect(view.empty).toBe(false)
    expect(view.waiting.map((row) => [row.runId, row.place, row.highlighted, row.where])).toEqual([
      ['first', 'next in line', false, 'thefactory-ui'],
      ['this', '2nd in line', true, 'thefactory-ui'],
      ['third', '3rd in line', false, 'thefactory-ui'],
    ])
    expect(view.planning.map((row) => [row.runId, row.place, row.where])).toEqual([
      ['plan-a', 'next in line', 'Group shop'],
      ['plan-b', '2nd in line', 'thefactory-backend'],
    ])
    expect(waiting.map((row) => row.runId)).toEqual(['third', 'first', 'this'])
  })

  it('uses the scope project when the row has none of its own', () => {
    const view = runSlotsPanelView(
      slots({
        waiting: [
          {
            runId: 'bare',
            scope: { kind: 'project', projectId: 'from-scope' },
            title: 'Bare',
            position: 1,
          },
        ],
      }),
      'other',
    )
    expect(view.waiting[0]?.where).toBe('from-scope')
  })

  it('is empty when both lines are empty, and when there is no snapshot', () => {
    expect(runSlotsPanelView(slots(), 'this')).toEqual({ waiting: [], planning: [], empty: true })
    expect(runSlotsPanelView(undefined, 'this').empty).toBe(true)
  })
})

describe('stripRunSlotWaitParenthetical', () => {
  it('drops a run-slot parenthetical and a planning one, and keeps another blocker', () => {
    expect(
      stripRunSlotWaitParenthetical(
        'Waiting for a free run slot (7 of 10 runs working, number 2 in line) and a review',
      ),
    ).toBe('Waiting for a free run slot and a review')
    expect(
      stripRunSlotWaitParenthetical(
        'Waiting for a free planning slot (1 of 2 planners at work on this machine, number 1 in line)',
      ),
    ).toBe('Waiting for a free planning slot')
    expect(
      stripRunSlotWaitParenthetical(
        'Waiting for a person (the reviewer) and a free run slot (3 of 10 runs working, number 4 in line) and a free planning slot (1 of 2 planners at work on this machine, number 1 in line)',
      ),
    ).toBe('Waiting for a person (the reviewer) and a free run slot and a free planning slot')
  })

  it('leaves a headline that is not a slot parenthetical unchanged', () => {
    const messages = [
      'Waiting for a person',
      'ui could not start.',
      '(3 of 10 runs queued, number 2 in line)',
      '  still spaced  ',
    ]
    for (const message of messages) {
      expect(stripRunSlotWaitParenthetical(message)).toBe(message)
    }
  })
})

describe('RUN_SLOTS_POLL_MS', () => {
  it('polls on the four-second cadence', () => {
    expect(RUN_SLOTS_POLL_MS).toBe(4000)
  })
})
