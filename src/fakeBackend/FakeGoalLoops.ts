import type {
  GoalAgentView,
  GoalLoopAnswer,
  GoalLoopView,
  ProcessRun,
} from 'thefactory-tools/types'
import type {
  GitDiffSummary,
  RaiseGoalLoopBudgetData,
  SignOffGoalLoopData,
  StartGoalLoopData,
} from '../headless/api/generated/types.gen'
import type { FakeRouteRequest } from './fakeBackendTypes'
import {
  FAKE_GOAL_LOOP_EVENT,
  FAKE_GOAL_LOOP_REFUSED as REFUSED,
  FAKE_GOAL_LOOP_SCENES,
  FAKE_GOAL_LOOP_START_SCENE,
  FAKE_GOAL_LOOP_TEXT as TEXT,
  FAKE_GOAL_ROUND_USD,
} from './fixtures/goalLoopConstants'
import {
  fakeFreshGoalLoop,
  fakeGoalAgentModel,
  fakeGoalBatchBroughtIn,
  fakeGoalBatchTakenOff,
  fakeGoalLoopDiffOf,
  fakeGoalLoopInstalling,
  fakeGoalLoopOnClock,
  fakeGoalLoopScene,
  fakeGoalLoopStopped,
  fakeGoalLoopWithRound,
  fakeGoalRoundRun,
  isFakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from './fixtures/goalLoops'
import { FAKE_GROUPS, FAKE_PROJECT_ID, FAKE_PROJECTS } from './fixtures/projects'

type Refuse = FakeRouteRequest['refuse']

/** What the fake's goal loops reach: its clock, its socket, and the scene it starts in. */
export interface FakeGoalLoopsOptions {
  scene?: string
  now?: () => number
  /** Moves the loop on by itself this often; without it only a read does. */
  tickMs?: number
  emit?: (event: string, data: unknown) => void
}

/**
 * The fake's one goal loop, on the project the clients open first: it stands in
 * one of the scenes, and every action of the person moves it on as the real
 * driver would. A loop at work goes on with the clock: its steps, runs and
 * turns take their usual times. Each change goes out over the socket. Any other project has no goal yet. One per route table, so each fake
 * server starts from its scene.
 */
export class FakeGoalLoops {
  private readonly _now: () => number
  private readonly _emit: (event: string, data: unknown) => void
  private _scene: FakeGoalLoopSceneId
  private _answer: GoalLoopAnswer
  /** The loop as it was when it was stopped: what it waited for it waits for again once started again. */
  private _stoppedAt: GoalLoopView | undefined
  private _started = 0

  constructor({
    scene = FAKE_GOAL_LOOP_START_SCENE,
    now = Date.now,
    tickMs,
    emit = () => {},
  }: FakeGoalLoopsOptions = {}) {
    if (!isFakeGoalLoopScene(scene)) throw new Error(REFUSED.noScene(scene, FAKE_GOAL_LOOP_SCENES))
    this._now = now
    this._emit = emit
    this._scene = scene
    this._answer = fakeGoalLoopScene(scene, { now: now() })
    if (tickMs === undefined) return
    const timer = setInterval(() => this.tick(), tickMs)
    ;(timer as unknown as { unref?: () => void }).unref?.()
  }

  /** The scene shown last, and every one there is. */
  scenes(): { scene: FakeGoalLoopSceneId; scenes: readonly FakeGoalLoopSceneId[] } {
    return { scene: this._scene, scenes: FAKE_GOAL_LOOP_SCENES }
  }

  /** Put the loop into a scene, as it is when that scene begins now. */
  show(scene: unknown, refuse: Refuse): GoalLoopAnswer {
    if (!isFakeGoalLoopScene(scene)) {
      return refuse(404, REFUSED.noScene(String(scene), FAKE_GOAL_LOOP_SCENES))
    }
    this._scene = scene
    this._stoppedAt = undefined
    return this._write(fakeGoalLoopScene(scene, { now: this._now() }))
  }

  /** Move the loop on to the present moment, and say so where that changed anything. */
  tick(): void {
    const { loop } = this._answer
    if (!loop) return
    const next = fakeGoalLoopOnClock(loop, this._now())
    if (JSON.stringify(next) !== JSON.stringify(loop)) this._put(next)
  }

  read(projectId: string, refuse: Refuse): GoalLoopAnswer {
    this.tick()
    if (projectId === FAKE_PROJECT_ID) return this._answer
    if (FAKE_GROUPS.some((group) => group.id === projectId)) return refuse(400, REFUSED.group)
    if (!FAKE_PROJECTS.some((project) => project.id === projectId)) {
      return refuse(404, REFUSED.noProject(projectId))
    }
    return { projectId, goals: [] }
  }

  start(body: StartGoalLoopData['body'], refuse: Refuse): GoalLoopAnswer {
    const { goals } = this.read(body.projectId, refuse)
    const goal = goals.find((held) => held.id === body.goalId)
    if (!goal) return refuse(404, REFUSED.goalMissing)
    const budgetUsd = body.spendCapUsd
    if (!(budgetUsd >= FAKE_GOAL_ROUND_USD)) {
      return refuse(400, REFUSED.budget(FAKE_GOAL_ROUND_USD))
    }
    const { loop } = this._answer
    if (loop && !this._isOver(loop)) return refuse(409, REFUSED.live(loop.name))
    this._stoppedAt = undefined
    const fresh = fakeFreshGoalLoop(
      this._answer.projectId,
      `fake-loop-started-${++this._started}`,
      goal,
      { now: this._now(), budgetUsd },
    )
    const at = { startedAt: this._now(), now: this._now(), isKnown: false }
    const { runner, cliTool, cliModel } = body
    if (runner !== 'cli') return this._put(fakeGoalLoopInstalling(fresh, at))
    const { turnLimit } = fresh.agents[0]!
    const agent: GoalAgentView = {
      runner,
      ...(cliTool ? { cli: cliTool } : {}),
      ...(cliModel ? { model: cliModel } : {}),
      turnLimit,
      name: [cliTool, cliModel].filter(Boolean).join(' · '),
      spentUsd: 0,
    }
    return this._put(
      fakeGoalLoopInstalling({ ...fresh, agent: fakeGoalAgentModel(agent), agents: [agent] }, at),
    )
  }

  stop(loopId: string, refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (this._isOver(loop)) return refuse(409, REFUSED.alreadyEnded)
    this._stoppedAt = loop
    return this._put(fakeGoalLoopStopped(loop, this._now()))
  }

  revive(loopId: string, refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (loop.state !== 'stopped' && loop.state !== 'ended') return refuse(409, REFUSED.notStopped)
    const before = this._stoppedAt
    this._stoppedAt = undefined
    if (before?.waits && before.waits.kind !== 'host-fault') {
      return this._put({
        ...loop,
        state: before.state,
        line: before.waits.text,
        waits: before.waits,
        ...(before.work ? { work: before.work } : {}),
      })
    }
    return this._put(
      this._nextRound(loop, loop.state === 'stopped' ? this._openBatch(loop) : undefined),
    )
  }

  goOn(loopId: string, refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    const { waits } = loop
    if (waits?.kind === 'host-fault') {
      const open = loop.rounds.find((round) => !round.result)
      if (!open) {
        const isApproved = waits.text.startsWith(TEXT.waitPartlyBroughtIn(''))
        return this._put(this._nextRound(loop, isApproved ? undefined : this._openBatch(loop)))
      }
      const rounds = loop.rounds.filter((round) => round !== open)
      return this._put(
        fakeGoalLoopWithRound(
          { ...loop, rounds, spentUsd: loop.spentUsd - open.costUsd },
          open.batch,
          { startedAt: open.startedAt, now: this._now(), measuredSince: this._now() },
        ),
      )
    }
    if (waits?.kind !== 'not-confirmed') return refuse(409, REFUSED.nothingToGoOnFrom)
    return this._put(this._nextRound(loop))
  }

  /** Raise the budget; a loop that waited for it goes on once a whole round fits in what is left. */
  raise(
    loopId: string,
    { byUsd }: RaiseGoalLoopBudgetData['body'],
    refuse: Refuse,
  ): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (!(byUsd > 0)) return refuse(400, REFUSED.raise)
    if (this._isOver(loop)) return refuse(409, REFUSED.alreadyEnded)
    const raised = { ...loop, budgetUsd: loop.budgetUsd + byUsd }
    const goesOn =
      loop.waits?.kind === 'budget' && raised.budgetUsd - raised.spentUsd >= FAKE_GOAL_ROUND_USD
    return this._put(goesOn ? this._nextRound(raised) : raised)
  }

  signOff(loopId: string, body: SignOffGoalLoopData['body'], refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    const pack = loop.waits?.signOff
    if (!pack) return refuse(409, REFUSED.notAtSignOff)
    if (body.commit !== pack.confirmation.commit) return refuse(409, REFUSED.otherCommit)
    if (body.choice === 'reject') {
      const why = TEXT.rejected(body.note?.trim())
      return this._put(this._nextRound(fakeGoalBatchTakenOff(loop, why)))
    }
    const signedOff = fakeGoalBatchBroughtIn(loop)
    if (pack.after > loop.target) return this._put(this._nextRound(signedOff))
    const { waits: _waits, work: _work, ...rest } = signedOff
    return this._put({ ...rest, state: 'reached', line: TEXT.endedTarget })
  }

  look(loopId: string, refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (loop.now === undefined) return this._answer
    return this._put({ ...loop, look: { at: this._now(), value: loop.now } })
  }

  /** The change between two commits of the loop; none when they are not its own. */
  diff(refs: { baseRef: string; headRef: string }): GitDiffSummary | undefined {
    return fakeGoalLoopDiffOf(this._answer.loop, refs)
  }

  /** The process run of the round at work. */
  run(): ProcessRun | undefined {
    return this._answer.loop && fakeGoalRoundRun(this._answer.loop, this._now())
  }

  private _isOver({ state }: GoalLoopView): boolean {
    return state === 'reached' || state === 'stopped' || state === 'ended'
  }

  private _loop(loopId: string, refuse: Refuse): GoalLoopView {
    const { loop } = this._answer
    return loop?.id === loopId ? loop : refuse(404, REFUSED.loopMissing)
  }

  private _openBatch(loop: GoalLoopView): number {
    return Math.max(1, ...loop.rounds.map((round) => round.batch))
  }

  private _nextBatch(loop: GoalLoopView): number {
    return loop.rounds.length > 0 ? this._openBatch(loop) + 1 : 1
  }

  /** The next round at work: in a new batch, unless the open one goes on. */
  private _nextRound(loop: GoalLoopView, batch = this._nextBatch(loop)): GoalLoopView {
    const agents = loop.agents.map(({ away: _away, ...agent }) => agent)
    const now = this._now()
    return fakeGoalLoopWithRound({ ...loop, agents }, batch, { startedAt: now, now })
  }

  private _put(loop: GoalLoopView): GoalLoopAnswer {
    return this._write({ ...this._answer, loop })
  }

  private _write(answer: GoalLoopAnswer): GoalLoopAnswer {
    this._answer = answer
    this._emit(FAKE_GOAL_LOOP_EVENT, answer)
    return answer
  }
}
