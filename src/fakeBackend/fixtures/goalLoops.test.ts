import { describe, expect, it } from 'vitest'
import {
  GOAL_LOOP_LIMITS_SHOWN,
  GOAL_LOOP_TEXT,
  GOAL_ROUND_PROCESS_DEFINITION,
} from 'thefactory-tools/constants'
import type { GoalLoopView } from 'thefactory-tools/types'
import { getFilePatch } from 'thefactory-tools/utils'
import {
  goalLoopDashboard,
  goalLoopDiffKey,
  goalRoundPanel,
  goalRoundRows,
  goalSignOffPanel,
} from '../../headless/utils/goalLoopView'
import { GOAL_LOOP_UPDATE_EVENT } from '../../headless/utils/goalLoopViewConstants'
import {
  FAKE_GOAL_LOOP_EVENT,
  FAKE_GOAL_LOOP_LIMITS_SHOWN,
  FAKE_GOAL_LOOP_NOW,
  FAKE_GOAL_LOOP_REFUSED,
  FAKE_GOAL_LOOP_SCENES,
  FAKE_GOAL_LOOP_TEXT as FAKE,
  FAKE_GOAL_TESTS,
} from './goalLoopConstants'
import {
  fakeGoalLoopDiffOf,
  fakeGoalLoopScene,
  fakeGoalRoundRun,
  type FakeGoalLoopSceneId,
} from './goalLoops'

const now = FAKE_GOAL_LOOP_NOW
const answer = (scene: FakeGoalLoopSceneId) => fakeGoalLoopScene(scene, { now })
const loopOf = (scene: FakeGoalLoopSceneId): GoalLoopView => answer(scene).loop!
const page = (scene: FakeGoalLoopSceneId) =>
  goalLoopDashboard(loopOf(scene), { now, look: loopOf(scene).look })
const WITH_LOOP = FAKE_GOAL_LOOP_SCENES.filter((scene) => scene !== 'none')

describe('the sample goal loop', () => {
  it('speaks in the tools’ own words', () => {
    const { round, reading, shown, wait, ended, environment, progress, goal, refused } =
      GOAL_LOOP_TEXT
    const pairs: [string, string][] = [
      [FAKE.fewerFailing(3), round.fewerFailing(3)],
      [FAKE.noGain, round.noGain],
      [FAKE.gainTooSmall(1, 2), round.gainTooSmall(1, 2)],
      [FAKE.damage(3), round.damage(3)],
      [FAKE.path('a'), round.path(['a'])],
      [FAKE.notBuilt('a'), round.notBuilt('a')],
      [FAKE.reportMissing, reading.reportMissing],
      [FAKE.stopped, round.stopped],
      [FAKE.rejected, round.rejected],
      [FAKE.notConfirmed('a'), round.notConfirmed('a')],
      [FAKE.limit('a', 'b'), shown.limit('a', 'b')],
      [FAKE.fixtureName('a'), shown.fixtureName('a')],
      [FAKE.expectedValue('a'), shown.expectedValue('a')],
      [FAKE.fewerExpectations('a', 2, 3), shown.fewerExpectations('a', 2, 3)],
      [FAKE.watchedFile('a'), shown.watchedFile('a')],
      [FAKE.documentation('a'), shown.documentation('a')],
      [FAKE.waitSignOff(3), wait.signOff(3)],
      [FAKE.waitBudget, wait.budget],
      [FAKE.waitHostFault('a'), wait.hostFault('a')],
      [FAKE.waitNotConfirmed('a'), wait.notConfirmed('a')],
      [FAKE.endedTarget, ended.target],
      [FAKE.endedNoKeep(3), ended.noKeep(3)],
      [FAKE.endedStopped, ended.stopped],
      [FAKE.dockerAway, environment.dockerAway],
      [FAKE.attempt(2), progress.attempt(2)],
      [FAKE.allTests, progress.all],
      [FAKE.line('a', 3, 0), goal.line('a', 3, 0)],
      [FAKE.line('a', undefined, 0), goal.line('a', undefined, 0)],
      [FAKE.signOffAfter(3, 8), goal.signOffAfter(3, 8)],
      [FAKE.stopsAfter(3), goal.stopsAfter(3)],
      [FAKE.roundAtMost(40), goal.roundAtMost(40)],
      [FAKE.roundTitle('a', 2), GOAL_LOOP_TEXT.roundTitle('a', 2)],
      [FAKE_GOAL_LOOP_REFUSED.live('a'), refused.live('a')],
      [FAKE_GOAL_LOOP_REFUSED.group, refused.group],
      [FAKE_GOAL_LOOP_REFUSED.goalMissing, refused.goalMissing],
      [FAKE_GOAL_LOOP_REFUSED.loopMissing, refused.loopMissing],
      [FAKE_GOAL_LOOP_REFUSED.budget(40), refused.budget(40)],
      [FAKE_GOAL_LOOP_REFUSED.raise, refused.raise],
      [FAKE_GOAL_LOOP_REFUSED.otherCommit, refused.otherCommit],
      [FAKE_GOAL_LOOP_REFUSED.notAtSignOff, refused.notAtSignOff],
      [FAKE_GOAL_LOOP_REFUSED.nothingToGoOnFrom, refused.nothingToGoOnFrom],
      [FAKE_GOAL_LOOP_REFUSED.notStopped, refused.notStopped],
      [FAKE_GOAL_LOOP_REFUSED.alreadyEnded, refused.alreadyEnded],
    ]
    for (const [mine, theirs] of pairs) expect(mine).toBe(theirs)
    expect(FAKE_GOAL_LOOP_LIMITS_SHOWN).toEqual(GOAL_LOOP_LIMITS_SHOWN)
    expect(FAKE_GOAL_LOOP_EVENT).toBe(GOAL_LOOP_UPDATE_EVENT)
  })

  it('adds up in every scene: numbers, money, commits and batches', () => {
    for (const scene of WITH_LOOP) {
      const loop = loopOf(scene)
      let level = loop.start!
      let tip = loop.rounds[0]!.from
      let batch = 1
      for (const [i, round] of loop.rounds.entries()) {
        const at = `${scene}, round ${round.n}`
        expect(round.n, at).toBe(i + 1)
        expect(round.before, at).toBe(level)
        expect(round.from, at).toBe(tip)
        expect(round.batch, at).toBeGreaterThanOrEqual(batch)
        expect(round.batch, at).toBeLessThanOrEqual(batch + 1)
        batch = round.batch
        expect(round.steps, at).toHaveLength(5)
        if (round.after !== undefined)
          expect(round.repaired, at).toHaveLength(round.before - round.after)
        if (round.endedAt) expect(round.startedAt, at).toBeLessThan(round.endedAt)
        if (round.result !== 'kept') continue
        expect(round.repaired.length, at).toBeGreaterThanOrEqual(2)
        level = round.after!
        tip = round.commit!
      }
      expect(loop.now, scene).toBe(level)
      const cost = loop.rounds.reduce((sum, round) => sum + round.costUsd, 0)
      expect(loop.spentUsd, scene).toBeCloseTo(cost)
      expect(loop.spentUsd, scene).toBeLessThanOrEqual(loop.budgetUsd)
      expect(Object.keys(answer(scene)).sort(), scene).toEqual(['goals', 'loop', 'projectId'])
    }
    expect(new Set(FAKE_GOAL_TESTS).size).toBe(31)
  })

  it('shows each state it is named after', () => {
    expect(page('working')).toMatchObject({
      header: { tone: { label: 'Working' } },
      live: { title: 'Round 16', step: 'Measure · all tests', duration: '37m', cost: '$9.50' },
    })
    expect(page('needs').needs).toEqual({
      title: 'Sign off 3 kept changes',
      line: 'What breaks? · 19 → 12',
    })
    expect(page('budget').banner).toMatchObject({ kind: 'budget' })
    expect(page('budget').tiles[3]).toMatchObject({ value: '$258', sub: 'of $260', spent: true })
    expect(page('reached').banner?.title).toBe('Target reached: 0')
    expect(page('stopped').header).toMatchObject({ canStartAgain: true, canStop: false })
    expect(page('ended')).toMatchObject({ quiet: 'Stopped: 3 rounds without a keep' })
    expect(page('host-fault').banner).toMatchObject({
      title: 'The last round could not be measured, twice',
      body: 'Docker is not running. The round’s work is safe and nothing was decided.',
    })
    expect(page('not-confirmed').banner?.body).toContain('2 tests that passed now fail.')
    expect(answer('none')).not.toHaveProperty('loop')
    expect(answer('none').goals[0]!.line).toBe('Counted tests failing: down to 0')
  })

  it('opens with what is new since the look, in the figures of the accepted board', () => {
    expect(page('needs').since).toMatchObject({
      ago: '22 h ago',
      number: '15 → 12',
      rounds: '2 rounds',
      results: '1 kept, 1 dropped',
      cost: '$34.70',
    })
    const rows = goalRoundRows(loopOf('needs'), {
      now,
      look: loopOf('needs').look,
      only: 'all',
      all: false,
    })
    expect(rows).toMatchObject({ meta: '15 done · 8 kept', more: 'Show all 15' })
    expect(rows.rows[0]).toMatchObject({ when: '6 h ago', duration: '1h 00m', cost: '$19.70' })
    expect(rows.rows[2]!.lookAbove).toBe(true)
    expect(page('needs').header.since).toBe('since 14 Dec')
  })

  it('puts a pasted answer on top of the sign-off, and into its change', () => {
    const loop = loopOf('needs-pasted')
    const panel = goalSignOffPanel(loop)!
    expect(panel.first!.lines[0]).toEqual({
      text: 'Holds a value the tests expect: billing/invoiceTotals.ts',
      round: 15,
    })
    expect(goalSignOffPanel(loopOf('needs'))!.first!.lines[0]!.text).not.toContain('Holds a value')
    const { whole } = panel
    const refs = { baseRef: whole.diff.from, headRef: whole.diff.commit }
    expect(fakeGoalLoopDiffOf(loop, refs)!.patch).toContain("'billing/invoiceTotals.ts'")
    expect(fakeGoalLoopDiffOf(loopOf('needs'), refs)!.patch).not.toContain('invoiceTotals')
  })

  it('has a change for everything a panel reads, each file with its part of the patch', () => {
    for (const scene of WITH_LOOP) {
      const loop = loopOf(scene)
      const panels = loop.rounds.flatMap((round) => goalRoundPanel(loop, round.n) ?? [])
      const refs = [
        ...panels.flatMap((panel) => panel.diff ?? []),
        ...(goalSignOffPanel(loop)?.diffs ?? []),
      ]
      expect(refs.length).toBeGreaterThan(10)
      for (const ref of refs) {
        const diff = fakeGoalLoopDiffOf(loop, { baseRef: ref.from, headRef: ref.commit })
        expect(diff, `${scene} ${goalLoopDiffKey(ref)}`).toBeDefined()
        for (const file of diff!.files) {
          const patch = getFilePatch(diff!.patch, file.path)!
          const [, before, after] = /@@ -\d+,(\d+) \+\d+,(\d+) @@/.exec(patch)!
          const lines = patch.split('\n').slice(4).filter(Boolean)
          expect(lines.filter((line) => !line.startsWith('+'))).toHaveLength(Number(before))
          expect(lines.filter((line) => !line.startsWith('-'))).toHaveLength(Number(after))
        }
      }
    }
    expect(fakeGoalLoopDiffOf(loopOf('needs'), { baseRef: 'a', headRef: 'b' })).toBeUndefined()
    expect(fakeGoalLoopDiffOf(undefined, { baseRef: 'a', headRef: 'b' })).toBeUndefined()
  })

  it('marks the run of the round at work as a round, with the steps of the real one', () => {
    const run = fakeGoalRoundRun(loopOf('working'))!
    expect(run).toMatchObject({
      id: 'fake-goal-round-16',
      title: 'What breaks?: round 16',
      goalRound: { loopId: loopOf('working').id, round: 16 },
    })
    expect(run.plan.steps.map(({ id, name, kind }) => ({ id, name, kind }))).toEqual(
      GOAL_ROUND_PROCESS_DEFINITION.steps.map(({ id, name, kind }) => ({ id, name, kind })),
    )
    expect(fakeGoalRoundRun(loopOf('needs'))).toBeUndefined()
  })
})
