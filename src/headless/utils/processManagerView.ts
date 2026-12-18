import {
  PROCESS_MANAGER_STATUS_HOLDING,
  PROCESS_MANAGER_STATUS_LOOKING,
} from 'thefactory-tools/constants'
import {
  processManagerBudget,
  processManagerDependencyLabel,
  processManagerEscalationLabel,
  processManagerWaitingText,
  processRunManagerParkState,
  processRunManagerSettings,
  processRunModel,
} from 'thefactory-tools/utils'
import type {
  ProcessManagerAutonomy,
  ProcessManagerLimits,
  ProcessRun,
} from 'thefactory-tools/types'

import { LAUNCH_MANAGER_COPY, PROCESS_MANAGER_AUTONOMY_OPTIONS } from './launchManagerConstants'
import { durationLabel } from './processLaunchCaps'
import { processManagerHandedOverLine } from './processManagerBudgetView'
import { PROCESS_MANAGER_HANDED_ON } from './processManagerViewConstants'
import type { ProcessRunManagerView } from './processManagerViewTypes'
import { runModelShortLabel } from './runModelChange'
import { timeAgo } from './time'

const counted = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`

/** A manager's limits in short: "20 turns · $10 · 2h · 5 questions". Pure. */
export function processManagerLimitsSummary(limits: ProcessManagerLimits): string {
  return [
    counted(limits.turns, 'turn'),
    `$${limits.spendUsd}`,
    durationLabel(limits.wallClockMs),
    counted(limits.questions, 'question'),
  ].join(' · ')
}

/** How far a manager goes and its limits in one line: "Act · 20 turns · $10 · 2h · 5 questions". Pure. */
export function processManagerSummary(
  autonomy: ProcessManagerAutonomy,
  limits: ProcessManagerLimits,
): string {
  return `${autonomyLabel(autonomy)} · ${processManagerLimitsSummary(limits)}`
}

function autonomyLabel(autonomy: ProcessManagerAutonomy): string {
  return (
    PROCESS_MANAGER_AUTONOMY_OPTIONS.find((option) => option.value === autonomy)?.label ?? autonomy
  )
}

/**
 * What a run's page shows of its agent manager, read off the run's top-level
 * record: the model, autonomy and limits its launch froze, what it is doing on the park the run waits at — looking,
 * waiting on a card it raised, holding until something lands, or handed to you
 * with its card and the answers it prepared — and its pre-read of a sign-off.
 */
export function processRunManagerView(run: ProcessRun, now: number): ProcessRunManagerView {
  const settings = processRunManagerSettings(run)
  const model = settings.model ?? processRunModel(run)
  const manager = run.manager
  const state = processRunManagerParkState(run, now)
  const escalation = state === 'escalated' ? manager?.escalation : undefined
  const hold = state === 'holding' ? manager?.hold : undefined
  const waited = escalation ? timeAgo(now, escalation.at) : ''
  const preRead =
    run.status === 'parked' && run.park?.reason === 'gate' ? manager?.preRead : undefined
  const spent =
    escalation?.why === 'budget'
      ? processManagerBudget({
          limits: settings.limits,
          ...(manager ? { manager } : {}),
        }).exhausted
      : undefined
  const label = LAUNCH_MANAGER_COPY.chip(
    model ? runModelShortLabel(model) : LAUNCH_MANAGER_COPY.runModel,
  )
  return {
    label,
    title: `${label} · ${autonomyLabel(settings.autonomy)}`,
    detail: processManagerSummary(settings.autonomy, settings.limits),
    ...(state === 'looking'
      ? { status: { state, text: PROCESS_MANAGER_STATUS_LOOKING } }
      : state === 'waiting'
        ? { status: { state, text: processManagerWaitingText(manager?.turn?.waitingOn ?? []) } }
        : hold
          ? {
              status: {
                state: 'holding' as const,
                text: PROCESS_MANAGER_STATUS_HOLDING(processManagerDependencyLabel(hold.dependsOn)),
              },
            }
          : {}),
    ...(escalation
      ? {
          escalation: {
            reason: processManagerEscalationLabel(escalation),
            line: spent
              ? processManagerHandedOverLine(spent, settings.limits)
              : escalation.recommendation,
            handedOn: PROCESS_MANAGER_HANDED_ON(waited),
            what: escalation.what.split('\n').filter((line) => line.trim() !== ''),
            found: escalation.found,
            tried: escalation.tried,
            recommendation: escalation.recommendation,
            runId: escalation.runId,
            answers: escalation.answers ?? [],
            ...(escalation.moreTries ? { moreTries: escalation.moreTries } : {}),
            ...(escalation.recommendedChoice
              ? { recommendedChoice: escalation.recommendedChoice }
              : {}),
          },
        }
      : {}),
    ...(preRead ? { preRead: { summary: preRead.summary, items: preRead.items } } : {}),
  }
}
