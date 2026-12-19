import {
  PROCESS_TURN_LIMIT_LABEL,
  PROCESS_TURN_LIMIT_MAX,
  PROCESS_TURN_LIMIT_MIN,
} from 'thefactory-tools/constants'
import {
  processDefaultTurnLimit,
  processRunModel,
  processRunTurnLimit,
  processTurnLimitHint,
  processTurnLimitProblem,
} from 'thefactory-tools/utils'
import type {
  ProcessParkChoice,
  ProcessRetryMode,
  ProcessRetryOffer,
  ProcessRun,
  ProcessTurnLimit,
} from 'thefactory-tools/types'

import {
  processRetryDefinitionChoiceStart,
  processRetryDefinitionsOf,
} from './processRetryDefinitions'
import { processRetrySpendStart } from './processRetrySpendView'
import { PROCESS_TURN_LIMIT_SLIDER_LABEL } from './processTurnLimitViewConstants'
import type { ProcessRetryPick, ProcessTurnLimitView } from './processTurnLimitViewTypes'

function viewOf(limit: ProcessTurnLimit, runner: 'api' | 'cli' | undefined): ProcessTurnLimitView {
  return {
    limited: limit.limitTurns,
    maxTurns: limit.maxTurns,
    label: PROCESS_TURN_LIMIT_LABEL,
    sliderLabel: PROCESS_TURN_LIMIT_SLIDER_LABEL,
    hint: processTurnLimitHint(runner),
    min: PROCESS_TURN_LIMIT_MIN,
    max: PROCESS_TURN_LIMIT_MAX,
  }
}

/** The turn-limit control a launch starts from, for the transport its agents will run on. */
export function processLaunchTurnLimitView(
  runner: 'api' | 'cli' | undefined,
): ProcessTurnLimitView {
  return viewOf(processDefaultTurnLimit(runner), runner)
}

/**
 * The turn-limit control a launch's approval starts from: the limit the agent
 * asked for when it named a valid one, else the default for the transport.
 */
export function processGrantTurnLimitView(
  asked: unknown,
  runner: 'api' | 'cli' | undefined,
): ProcessTurnLimitView {
  return processTurnLimitProblem(asked)
    ? processLaunchTurnLimitView(runner)
    : viewOf(asked as ProcessTurnLimit, runner)
}

/** The turn-limit control on a run: the limit its step agents are held to now. */
export function processRunTurnLimitView(
  run: Pick<ProcessRun, 'turnLimit' | 'input' | 'modelOverride'>,
): ProcessTurnLimitView {
  return viewOf(processRunTurnLimit(run), processRunModel(run)?.runner)
}

/** The limit a turn-limit control holds, as the run takes it. */
export function processTurnLimitOfView(
  view: Pick<ProcessTurnLimitView, 'limited' | 'maxTurns'>,
): ProcessTurnLimit {
  return { limitTurns: view.limited, maxTurns: view.maxTurns }
}

/** The retry choice of a park, when trying again lets the person pick how the step's agent starts, its turns, its spend, or which definitions it runs. */
export function processRetryChoiceOf(
  choices: readonly ProcessParkChoice[],
): ProcessParkChoice | undefined {
  return choices.find(
    (c) =>
      c.choice === 'retry' &&
      (c.retry || c.turnLimit || c.spendCap || !!processRetryDefinitionsOf(c)),
  )
}

/**
 * What a retry starts from before the person changes anything: the step's
 * default, the offered limit — none to send when the raise offers no limit,
 * so the run's own applies — and this run's definitions when a newer one is
 * offered.
 */
export function processRetryPickStart(choice: ProcessParkChoice): ProcessRetryPick {
  const limit = choice.turnLimit
  const spend = choice.spendCap
  const definitions = processRetryDefinitionChoiceStart(choice)
  return {
    ...(choice.retry ? { retryMode: choice.retry.defaultMode } : {}),
    ...(definitions ? { definitions } : {}),
    ...(spend ? { spendText: processRetrySpendStart(spend), spendUsd: spend.suggestedUsd } : {}),
    ...(limit?.suggested.limitTurns ? { turnLimit: limit.suggested } : {}),
  }
}

/**
 * How the retried agent starts as the card shows it — what answering would
 * send: the person's pick, else the offer's default, and a clean agent when
 * the agent cannot carry on.
 */
export function processRetryModeShown(
  offer: ProcessRetryOffer,
  pick: Pick<ProcessRetryPick, 'retryMode'>,
): ProcessRetryMode {
  if (!offer.canContinue) return 'fresh'
  return pick.retryMode ?? offer.defaultMode
}

/**
 * What answering with `offer` sends of a retry pick: a turn limit only for the
 * retry that raises it — the one picked, else the suggested one — and never
 * for a retry that raises none, whatever was picked before.
 */
export function processRetryAnswerPick(
  offer: ProcessParkChoice,
  pick: ProcessRetryPick,
): ProcessRetryPick {
  const { turnLimit, ...rest } = pick
  if (!offer.turnLimit) return rest
  const raised = turnLimit ?? processRetryPickStart(offer).turnLimit
  return raised ? { ...rest, turnLimit: raised } : rest
}

/** The limit a raise's turn control shows: the one picked, else the one the raise offers, no limit included. */
export function processRetryTurnLimitShown(
  offer: ProcessParkChoice,
  pick: Pick<ProcessRetryPick, 'turnLimit'>,
): ProcessTurnLimit | undefined {
  return offer.turnLimit ? (pick.turnLimit ?? offer.turnLimit.suggested) : undefined
}

/** The turn-limit control a park's raise starts from: the offered limit, on the run's transport. */
export function processRetryTurnLimitView(
  run: Pick<ProcessRun, 'turnLimit' | 'input' | 'modelOverride'>,
  limit: ProcessTurnLimit,
): ProcessTurnLimitView {
  return viewOf(limit, processRunModel(run)?.runner)
}
