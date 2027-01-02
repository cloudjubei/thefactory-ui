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
import { GOAL_LOOP_COPY, GOAL_LOOP_UPDATE_EVENT } from '../../headless/utils/goalLoopViewConstants'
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
/** The scenes of a loop that has ended a round. */
const WITH_LOOP = FAKE_GOAL_LOOP_SCENES.filter(
  (scene) => scene !== 'none' && !/^(installing|reading)/.test(scene),
)

describe('the sample goal loop', () => {
  it('speaks in the tools’ own words', () => {
    const { round, reading, shown, wait, ended, environment, progress, goal, refused, agent } =
      GOAL_LOOP_TEXT
    const pairs: [string, string][] = [
      [FAKE.fewerFailing(3), round.fewerFailing(3)],
      [FAKE.noGain, round.noGain],
      [FAKE.gainTooSmall(1, 2), round.gainTooSmall(1, 2)],
      [FAKE.damage(1), round.damage(1)],
      [FAKE.damage(3), round.damage(3)],
      [FAKE.path('a'), round.path(['a'])],
      [FAKE.notBuilt('a'), round.notBuilt('a')],
      [FAKE.reportMissing, reading.reportMissing],
      [FAKE.stopped, round.stopped],
      [FAKE.spent, round.spent],
      [FAKE.builtOnRejected, round.builtOnRejected],
      [FAKE.builtOnNotConfirmed, round.builtOnNotConfirmed],
      [FAKE.waitBudgetAt(3, 'Review'), wait.budgetAt(3, 'Review')],
      [FAKE.waitKept(3, 'Review'), wait.kept(3, 'Review')],
      [FAKE.agentNotStarted, round.agentNotStarted],
      [FAKE.rejected(), round.rejected],
      [FAKE.waitPartlyBroughtIn('a'), wait.partlyBroughtIn('a')],
      [FAKE.rejected('a'), `${round.rejected}: a`],
      [FAKE.notConfirmed('a'), round.notConfirmed('a')],
      [FAKE.limit('a', 'b'), shown.limit('a', 'b')],
      [FAKE.fixtureName('a'), shown.fixtureName('a')],
      [FAKE.expectedValue('a'), shown.expectedValue('a')],
      [FAKE.fewerExpectations('a', 2, 3), shown.fewerExpectations('a', 2, 3)],
      [FAKE.watchedFile('a'), shown.watchedFile('a')],
      [FAKE.documentation('a'), shown.documentation('a')],
      [FAKE.waitSignOff(3), wait.signOff(3)],
      [FAKE.waitBudget, wait.budget],
      [FAKE.waitOverlap(['a', 'b']), wait.overlap(['a', 'b'])],
      [FAKE.waitHostFault('a'), wait.hostFault('a')],
      [FAKE.waitNotConfirmed('a'), wait.notConfirmed('a')],
      [FAKE.endedTarget, ended.target],
      [FAKE.endedNoKeep(3), ended.noKeep(3)],
      [FAKE.endedStopped, ended.stopped],
      [FAKE.dockerAway, environment.dockerAway],
      [FAKE.attempt(2), progress.attempt(2)],
      [FAKE.starting, progress.starting],
      [FAKE.tests.counted, progress.counted],
      [FAKE.tests.all, progress.all],
      [FAKE.tests.again, progress.again],
      [FAKE.agentFailed('a'), round.agentFailed('a')],
      [FAKE.planUsed, agent.planUsed],
      [FAKE.signInLost, agent.signInLost],
      [FAKE.apiAgent('a'), agent.api('a')],
      [FAKE.agentIs('a', 'b'), wait.agentIs('a', 'b')],
      [FAKE.noAgent(['a', 'b']), wait.noAgent(['a', 'b'])],
      [FAKE.noAgentYet(['a', 'b']), wait.noAgentYet(['a', 'b'])],
      [FAKE.line('a', 3, 0), goal.line('a', 3, 0)],
      [FAKE.line('a', undefined, 0), goal.line('a', undefined, 0)],
      [FAKE.signOffAfter(3, 8), goal.signOffAfter(3, 8)],
      [FAKE.stopsAfter(3), goal.stopsAfter(3)],
      [FAKE.roundTitle('a', 2), GOAL_LOOP_TEXT.roundTitle('a', 2)],
      [FAKE_GOAL_LOOP_REFUSED.live('a'), refused.live('a')],
      [FAKE_GOAL_LOOP_REFUSED.group, refused.group],
      [FAKE_GOAL_LOOP_REFUSED.goalMissing, refused.goalMissing],
      [FAKE_GOAL_LOOP_REFUSED.loopMissing, refused.loopMissing],
      [FAKE_GOAL_LOOP_REFUSED.budget, refused.budget],
      [FAKE_GOAL_LOOP_REFUSED.raise, refused.raise],
      [FAKE_GOAL_LOOP_REFUSED.noAgents, refused.noAgents],
      [FAKE_GOAL_LOOP_REFUSED.agentTwice('a'), refused.agentTwice('a')],
      [FAKE_GOAL_LOOP_REFUSED.agentCap('a'), refused.agentCap('a')],
      [FAKE_GOAL_LOOP_REFUSED.agentShareMissing('a', 'b'), refused.agentShareMissing('a', 'b')],
      [FAKE_GOAL_LOOP_REFUSED.agentsMoved, refused.agentsMoved],
      [FAKE_GOAL_LOOP_REFUSED.agentMissing, refused.agentMissing],
      [FAKE_GOAL_LOOP_REFUSED.agentLimitUsed('a', 90), refused.agentLimitUsed('a', 90)],
      [FAKE_GOAL_LOOP_REFUSED.noListPrice('a', ['b']), refused.noListPrice('a', ['b'])],
      [FAKE_GOAL_LOOP_REFUSED.modelRoutesItself('a', ['b']), refused.modelRoutesItself('a', ['b'])],
      [FAKE_GOAL_LOOP_REFUSED.pickModel, refused.pickModel],
      [FAKE.limitUsed(90), agent.capUsed(90)],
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

  const isMoved = ({ why }: GoalLoopView['rounds'][number]) => why.startsWith(FAKE.notConfirmed(''))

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
        const wasKept = round.result === 'kept' || isMoved(round)
        if (!wasKept) continue
        expect(round.repaired.length, at).toBeGreaterThanOrEqual(2)
        level = round.after!
        tip = round.commit!
      }
      const taken = loop.rounds.find(isMoved)
      expect(taken !== undefined, scene).toBe(scene === 'not-confirmed')
      expect(loop.now, scene).toBe(taken ? taken.before : level)
      const cost = loop.rounds.reduce((sum, round) => sum + round.costUsd, 0)
      expect(loop.spentUsd, scene).toBeCloseTo(cost)
      const isUsedUp = loop.spentUsd >= loop.budgetUsd
      expect(isUsedUp, scene).toBe(['budget', 'budget-between', 'needs-paused'].includes(scene))
      expect(Object.keys(answer(scene)).sort(), scene).toEqual(['goals', 'loop', 'projectId'])
    }
    expect(new Set(FAKE_GOAL_TESTS).size).toBe(31)
  })

  it('closes a batch only for a reason the loop has', () => {
    const others: Partial<Record<FakeGoalLoopSceneId, Record<number, string>>> = {
      between: { 2: 'its budget, raised since' },
      confirm: { 2: 'its budget, raised since' },
      'bring-in': { 2: 'its budget, raised since' },
      needs: { 2: 'its budget, raised since' },
      'needs-pasted': { 2: 'its budget, raised since' },
      'not-brought-in': { 2: 'its budget, raised since' },
      'checkout-behind': { 2: 'its budget, raised since' },
      'not-confirmed': { 2: 'its budget, raised since' },
      budget: { 3: 'its budget, raised since' },
      'budget-between': { 3: 'its budget' },
      'no-agent': { 3: 'no agent, one came back since' },
      reached: { 4: 'the target' },
      ended: { 3: 'three rounds without a keep' },
    }
    for (const scene of WITH_LOOP) {
      const { rounds, state } = loopOf(scene)
      const last = rounds.at(-1)!.batch
      const lastClosed = scene === 'budget-between' || state === 'reached' || state === 'ended'
      for (let batch = 1; batch <= (lastClosed ? last : last - 1); batch++) {
        const own = rounds.filter((round) => round.batch === batch)
        const kept = own.filter((round) => round.result === 'kept').length
        const counted = own.filter((round) => round.result !== 'void').length
        const why = kept >= 3 || counted >= 8 ? 'its limits' : others[scene]?.[batch]
        expect(why, `${scene}, batch ${batch}: ${kept} kept of ${counted}`).toBeDefined()
      }
    }
  })

  it('has every kept round of a signed-off batch in the project, and nothing else', () => {
    const isLastIn = ['budget-between', 'reached', 'ended', 'checkout-behind']
    for (const scene of WITH_LOOP) {
      const { rounds } = loopOf(scene)
      const open = isLastIn.includes(scene) ? Infinity : rounds.at(-1)!.batch
      for (const { n, batch, result, broughtIn } of rounds)
        expect(broughtIn, `${scene}, round ${n}`).toBe(result === 'kept' && batch < open)
    }
  })

  it('says of the last kept round whether it is in the project', () => {
    const note = (scene: FakeGoalLoopSceneId) => goalRoundPanel(loopOf(scene), 15)!.note
    const { signedOff, keptOnly } = GOAL_LOOP_COPY.round
    for (const scene of ['working', 'needs', 'host-fault', 'stopped'] as const)
      expect(note(scene), scene).toBe(keptOnly)
    for (const scene of ['budget', 'reached', 'ended', 'checkout-behind'] as const)
      expect(note(scene), scene).toBe(signedOff)
  })

  it('gives every round that ended its verdict, and none that was dropped unmeasured a measurement', () => {
    const steps = (n: number, scene: FakeGoalLoopSceneId = 'stopped') =>
      loopOf(scene).rounds[n - 1]!.steps.map((step) => step.state)
    expect(steps(15)).toEqual(['done', 'done', 'done', 'done', 'done'])
    expect(steps(6)).toEqual(['done', 'off', 'off', 'off', 'done'])
    expect(steps(12)).toEqual(['done', 'done', 'off', 'off', 'done'])
    expect(steps(10)).toEqual(['done', 'done', 'done', 'bad', 'done'])
    expect(steps(16)).toEqual(['done', 'done', 'done', 'paused', 'off'])
    expect(steps(16, 'not-started')).toEqual(['paused', 'off', 'off', 'off', 'off'])
  })

  it('has a round that stands still in every scene that stops one, and calls it nothing else', () => {
    const stopped = {
      budget: ['Review', 'spent'],
      'needs-paused': ['Build', 'spent'],
      stopped: ['Measure', 'stopped'],
      'host-fault': ['Measure', 'host-fault'],
      'not-started': ['Build', 'host-fault'],
      limit: ['Build', 'agent'],
      'next-try': ['Build', 'agent'],
      'no-agent': ['Build', 'agent'],
      'agents-away': ['Build', 'agent'],
    } as const
    for (const scene of WITH_LOOP) {
      const { rounds, waits } = loopOf(scene)
      const round = rounds.find((of) => of.paused)
      const want = stopped[scene as keyof typeof stopped]
      expect(round !== undefined, scene).toBe(want !== undefined)
      if (!round) continue
      expect(round.steps.find(({ state }) => state === 'paused')?.name, scene).toBe(want[0])
      expect(round.paused!.cause, scene).toBe(want[1])
      for (const part of ['result', 'endedAt', 'after'])
        expect(round, scene).not.toHaveProperty(part)
      if (waits) expect(waits.round, scene).toBe(round.n)
    }
  })

  it('shows each state it is named after', () => {
    expect(page('working')).toMatchObject({
      header: { tone: { label: 'Working' } },
      work: { title: 'Round 16', line: 'Round 16: Measure, run 2', cost: '$16.40' },
    })
    expect(page('needs').needs).toEqual({
      title: 'Sign off 3 kept changes',
      line: 'What breaks? · 19 → 12',
    })
    expect(page('budget').banner).toMatchObject({
      kind: 'budget',
      body: '$270.14 of $270. Round 16 stopped at Review and goes on from there once you add budget.',
    })
    expect(page('budget').tiles[3]).toMatchObject({ value: '$270.14', sub: 'of $270', spent: true })
    expect(page('budget').work).toMatchObject({ line: 'Round 16 is paused at Review' })
    expect(page('budget-between').banner?.body).toBe(
      '$258.00 of $258. The next round starts once you add budget.',
    )
    expect(goalSignOffPanel(loopOf('needs-paused'))?.paused?.title).toBe(
      'Round 16 is paused at Build',
    )
    expect(page('reached').banner?.title).toBe('Target reached: 0')
    expect(page('stopped').header).toMatchObject({ canStartAgain: true, canStop: false })
    expect(page('ended')).toMatchObject({ work: { line: 'Stopped: 3 rounds without a keep' } })
    expect(page('host-fault').banner).toMatchObject({
      title: 'The last round could not be measured, twice',
      body: 'Docker is not running. Round 16 stopped at Measure and goes on from there.',
    })
    expect(page('host-fault').since).toMatchObject({ rounds: '3 rounds', cost: '$51.10' })
    expect(page('not-started').banner).toMatchObject({
      title: 'The loop could not go on, twice',
      body: 'Its agent did not start. Round 16 stopped at Build and goes on from there.',
    })
    expect(page('checkout-behind').banner).toMatchObject({
      title: 'Your checkout did not follow',
      body: expect.stringMatching(/^The work is in the base branch/),
    })
    expect(page('between')).toMatchObject({
      header: { tone: { label: 'Working' } },
      quiet: 'Nothing yet. It goes on by itself.',
    })
    expect(page('between')).not.toHaveProperty('needs')
    expect(page('not-brought-in').needs).toMatchObject({
      title: 'Sign off 3 kept changes',
      notice: expect.stringContaining('Nothing was brought in'),
    })
    expect(page('needs').needs).not.toHaveProperty('notice')
    expect(page('not-confirmed').banner?.body).toContain('2 tests that passed now fail.')
    expect(loopOf('not-confirmed').rounds[14]).toMatchObject({
      result: 'dropped',
      why: 'did not hold on the project as it is now: 2 tests that passed now fail',
    })
    expect(answer('none')).not.toHaveProperty('loop')
    expect(answer('none').goals[0]!.line).toBe('Counted tests failing: down to 0')
  })

  it('has a round that repaired more than it broke, and the next one going on from its work', () => {
    for (const scene of ['repairing', 'repaired'] as const) {
      const [near, repair] = loopOf(scene).rounds.slice(15)
      expect(near, scene).toMatchObject({ n: 16, result: 'dropped', lost: [{ now: 'failed' }] })
      expect(near!.repaired.length, scene).toBeGreaterThan(near!.lost.length)
      expect(repair, scene).toMatchObject({ n: 17, repairs: 16, from: near!.from })
    }
    expect(page('repairing').work).toMatchObject({
      title: 'Round 17',
      repairs: 'repairs round 16',
      tried: 'Link a callback only inside its own class',
    })
    const [repair, near] = goalRoundRows(loopOf('repaired'), { now, only: 'all', all: false }).rows
    expect(near!.line).toBe('Round 16 · 1 test that passed now fails')
    expect(repair).toMatchObject({
      result: 'kept',
      line: 'Round 17 · repairs round 16 · 4 fewer failing',
    })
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
      where: 'src/graph/affectedSubgraph.ts:132',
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
      if (scene !== 'agents-begun') expect(refs.length, scene).toBeGreaterThan(10)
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
    const run = fakeGoalRoundRun(loopOf('working'), now)!
    expect(run).toMatchObject({
      id: 'fake-goal-round-16',
      title: 'What breaks? · Round 16',
      goalRound: { loopId: loopOf('working').id, round: 16 },
    })
    expect(run.totals).toMatchObject({ costUsd: 16.4, workMs: 46 * 60_000 })
    expect(run.plan.steps.map(({ id, name, kind }) => ({ id, name, kind }))).toEqual(
      GOAL_ROUND_PROCESS_DEFINITION.steps.map(({ id, name, kind }) => ({ id, name, kind })),
    )
    expect(fakeGoalRoundRun(loopOf('needs'), now)).toBeUndefined()
  })
})
