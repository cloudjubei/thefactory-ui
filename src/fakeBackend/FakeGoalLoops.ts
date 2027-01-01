import type { GoalLoopAnswer, GoalLoopView, ProcessRun } from 'thefactory-tools/types'
import type {
  GitDiffSummary,
  RaiseGoalLoopBudgetData,
  SetGoalLoopAgentsData,
  SignOffGoalLoopData,
  StartGoalLoopData,
  TryGoalLoopAgentAgainData,
} from '../headless/api/generated/types.gen'
import type { FakeRouteRequest } from './fakeBackendTypes'
import {
  canFakeGoalAgentWork,
  fakeGoalAgents,
  isFakeGoalListRead,
  withFakeGoalAgents,
} from './fixtures/goalLoopAgents'
import {
  FAKE_GOAL_LOOP_EVENT,
  FAKE_GOAL_LOOP_REFUSED as REFUSED,
  FAKE_GOAL_LOOP_SCENES,
  FAKE_GOAL_LOOP_START_SCENE,
  FAKE_GOAL_LOOP_TEXT as TEXT,
} from './fixtures/goalLoopConstants'
import {
  fakeFreshGoalLoop,
  fakeGoalBatchBroughtIn,
  fakeGoalBatchTakenOff,
  fakeGoalLoopDiffOf,
  fakeGoalLoopInstalling,
  fakeGoalLoopOnClock,
  fakeGoalLoopOutOfBudget,
  fakeGoalLoopScene,
  fakeGoalLoopStopped,
  fakeGoalLoopWaiting,
  fakeGoalLoopWithRound,
  fakeGoalPausedRound,
  fakeGoalRoundGivenUp,
  fakeGoalRoundGoingOn,
  fakeGoalRoundRun,
  isFakeGoalLoopScene,
  type FakeGoalLoopSceneId,
} from './fixtures/goalLoops'
import { withFakeGoalTallies } from './fixtures/goalLoopTallies'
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
    if (!(budgetUsd > 0)) return refuse(400, REFUSED.budget)
    const { loop } = this._answer
    if (loop && !this._isOver(loop)) return refuse(409, REFUSED.live(loop.name))
    const agents = this._agentsAsked(body.agents, true, refuse)
    this._stoppedAt = undefined
    const fresh = fakeFreshGoalLoop(
      this._answer.projectId,
      `fake-loop-started-${++this._started}`,
      goal,
      { now: this._now(), budgetUsd, agents },
    )
    const at = { startedAt: this._now(), now: this._now(), isKnown: false }
    return this._put(fakeGoalLoopInstalling(fresh, at))
  }

  /** Another list, for the next round: a loop that waited for an agent goes on once one of it can work. */
  setAgents(
    loopId: string,
    { agents: asked, lastRead }: SetGoalLoopAgentsData['body'],
    refuse: Refuse,
  ): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    const agents = this._agentsAsked(asked, false, refuse)
    if (!isFakeGoalListRead(loop, lastRead)) return refuse(409, REFUSED.agentsMoved)
    return this._put(this._lookForAgent(withFakeGoalAgents(loop, agents, this._now())))
  }

  /** One agent that is not away any more, whatever its plan says; the list stays as it is. */
  tryAgain(
    loopId: string,
    { agentAt, lastRead }: TryGoalLoopAgentAgainData['body'],
    refuse: Refuse,
  ): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (!isFakeGoalListRead(loop, lastRead)) return refuse(409, REFUSED.agentsMoved)
    const agent = loop.agents[agentAt]
    if (!agent) return refuse(400, REFUSED.agentMissing)
    if (!agent.away) return this._answer
    if (!agent.away.failure) {
      const text = REFUSED.agentLimitUsed(agent.name, agent.spendCapUsd ?? 0)
      return refuse(409, text, { agentAt })
    }
    const { away: _away, ...back } = agent
    const agents = loop.agents.map((of) => (of === agent ? back : of))
    return this._put(this._lookForAgent({ ...loop, agents }))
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
        rounds: before.rounds,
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
    const held = this._loop(loopId, refuse)
    const loop = { ...held, agents: held.agents.map(({ away: _away, ...agent }) => agent) }
    const { waits } = loop
    if (waits?.kind === 'host-fault') {
      const isApproved = waits.text.startsWith(TEXT.waitPartlyBroughtIn(''))
      return this._put(this._nextRound(loop, isApproved ? undefined : this._openBatch(loop)))
    }
    if (waits?.kind !== 'not-confirmed') return refuse(409, REFUSED.nothingToGoOnFrom)
    const next = fakeGoalRoundGivenUp(loop, TEXT.builtOnNotConfirmed, this._now())
    return this._put(this._nextRound(next))
  }

  /** Raise the budget; a loop that waited for it goes on once any of it is left. */
  raise(
    loopId: string,
    { byUsd }: RaiseGoalLoopBudgetData['body'],
    refuse: Refuse,
  ): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    if (!(byUsd > 0)) return refuse(400, REFUSED.raise)
    if (this._isOver(loop)) return refuse(409, REFUSED.alreadyEnded)
    const raised = { ...loop, budgetUsd: loop.budgetUsd + byUsd }
    const goesOn = loop.waits?.kind === 'budget' && raised.budgetUsd > raised.spentUsd
    return this._put(goesOn ? this._nextRound(raised) : raised)
  }

  signOff(loopId: string, body: SignOffGoalLoopData['body'], refuse: Refuse): GoalLoopAnswer {
    const loop = this._loop(loopId, refuse)
    const pack = loop.waits?.signOff
    if (!pack) return refuse(409, REFUSED.notAtSignOff)
    if (body.commit !== pack.confirmation.commit) return refuse(409, REFUSED.otherCommit)
    if (body.choice === 'reject') {
      const why = TEXT.rejected(body.note?.trim())
      const off = fakeGoalBatchTakenOff(loop, why)
      return this._put(
        this._nextRound(fakeGoalRoundGivenUp(off, TEXT.builtOnRejected, this._now())),
      )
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

  /** The process run of the round at work, or of the one that stands still. */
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

  /** The round that stands still at work again, else the next one: in a new batch, unless the open one goes on. */
  private _nextRound(loop: GoalLoopView, batch = this._nextBatch(loop)): GoalLoopView {
    const now = this._now()
    const paused = fakeGoalPausedRound(loop)
    if (paused?.step !== 'Measure') {
      if (loop.spentUsd >= loop.budgetUsd) return fakeGoalLoopOutOfBudget(loop, now)
      if (!loop.agents.some((agent) => canFakeGoalAgentWork(agent, now))) {
        return fakeGoalLoopWaiting(loop, now)
      }
    }
    return paused
      ? fakeGoalRoundGoingOn(loop, { since: now, now })
      : fakeGoalLoopWithRound(loop, batch, { startedAt: now, now })
  }

  private _agentsAsked(
    asked: SetGoalLoopAgentsData['body']['agents'],
    isStart: boolean,
    refuse: Refuse,
  ) {
    const made = fakeGoalAgents(asked, isStart)
    if ('agents' in made) return made.agents
    const { status, text, agentAt } = made
    return refuse(status, text, agentAt === undefined ? undefined : { agentAt })
  }

  /** A loop that waits for an agent goes on once one of its list can work, else it waits on for the list it has now. */
  private _lookForAgent(loop: GoalLoopView): GoalLoopView {
    return loop.waits?.forAgent ? this._nextRound(loop, this._openBatch(loop)) : loop
  }

  private _put(loop: GoalLoopView): GoalLoopAnswer {
    return this._write({ ...this._answer, loop: withFakeGoalTallies(loop, this._now()) })
  }

  private _write(answer: GoalLoopAnswer): GoalLoopAnswer {
    this._answer = answer
    this._emit(FAKE_GOAL_LOOP_EVENT, answer)
    return answer
  }
}
