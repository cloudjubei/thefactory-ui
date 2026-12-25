import {
  PROCESS_MANAGER_STATUS_HOLDING,
  PROCESS_MANAGER_STATUS_LOOKING,
} from 'thefactory-tools/constants'
import {
  processManagerAskOnceState,
  processManagerBudget,
  processManagerDependencyUntil,
  processManagerEscalationLabel,
  processManagerStopCard,
  processManagerWaits,
  processManagerWaitingText,
  processRunManagerParkState,
  processRunManagerSettings,
  processRunModel,
} from 'thefactory-tools/utils'
import type {
  ProcessGroupRun,
  ProcessManagerAutonomy,
  ProcessManagerLimits,
  ProcessRun,
} from 'thefactory-tools/types'

import { LAUNCH_MANAGER_COPY, PROCESS_MANAGER_AUTONOMY_OPTIONS } from './launchManagerConstants'
import { durationLabel } from './processLaunchCaps'
import { processManagerHandedOverLine } from './processManagerBudgetView'
import {
  PROCESS_MANAGER_HANDED_ON,
  PROCESS_MANAGER_WAITS_COPY,
} from './processManagerViewConstants'
import type { ProcessManagerWaitRowView, ProcessRunManagerView } from './processManagerViewTypes'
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

/** A wait's reading after its label: one that starts by naming the label goes on from it. */
function readingAfter(label: string, seen: string | undefined): string | undefined {
  return seen?.startsWith(`${label} `) ? seen.slice(label.length + 1) : seen
}

/**
 * The waits the manager keeps on a run (`processManagerWaits`), as its waits
 * section lists them: what each waits for, its newest reading — or that it
 * cannot be read now, which keeps it waiting —, how long it has waited, why,
 * and how the run goes on once it ends. Pure.
 */
export function processManagerWaitRows(
  run: Pick<ProcessRun, 'status' | 'manager'>,
  now: number,
): ProcessManagerWaitRowView[] {
  return processManagerWaits(run).map((wait) => {
    const unread = wait.state === 'unknown'
    const reading = unread
      ? PROCESS_MANAGER_WAITS_COPY.unread(wait.seen)
      : readingAfter(wait.label, wait.seen)
    return {
      key: `${wait.runId}:${wait.parkedAt}`,
      label: wait.label,
      ...(reading ? { reading } : {}),
      unread,
      since: PROCESS_MANAGER_WAITS_COPY.since(durationLabel(Math.max(0, now - wait.since))),
      why: wait.why,
      then: PROCESS_MANAGER_WAITS_COPY.then[wait.resume],
      ...(wait.byPerson ? { chosen: PROCESS_MANAGER_WAITS_COPY.chosen } : {}),
    }
  })
}

/** The Manager chip's words for a run or a group run: its model, then how far it goes and its limits. */
function managerHeadView(
  run: Pick<ProcessRun, 'input' | 'modelOverride'>,
): Pick<ProcessRunManagerView, 'label' | 'title' | 'detail'> {
  const settings = processRunManagerSettings(run)
  const model = settings.model ?? processRunModel(run)
  const label = LAUNCH_MANAGER_COPY.chip(
    model ? runModelShortLabel(model) : LAUNCH_MANAGER_COPY.runModel,
  )
  return {
    label,
    title: `${label} · ${autonomyLabel(settings.autonomy)}`,
    detail: processManagerSummary(settings.autonomy, settings.limits),
  }
}

/**
 * What a group run's page shows of its own manager, the one on its own stops:
 * the model, autonomy and limits its launch froze, in the words a run's chip
 * uses. Pure.
 */
export function processGroupRunManagerView(
  group: Pick<ProcessGroupRun, 'input'>,
): ProcessRunManagerView {
  return managerHeadView(group)
}

/**
 * What a run's page shows of its agent manager, read off the run's top-level
 * record: the model, autonomy and limits its launch froze, what it is doing on the park the run waits at — looking,
 * waiting on a card it raised, holding until something comes in, or handed to you
 * with its card and the answers it prepared — the card it handed over while it
 * looks once more, as asked, and where that ask stands — and its pre-read of a
 * sign-off.
 */
export function processRunManagerView(run: ProcessRun, now: number): ProcessRunManagerView {
  const settings = processRunManagerSettings(run)
  const manager = run.manager
  const state = processRunManagerParkState(run, now)
  const escalation = state === 'escalated' ? processManagerStopCard(manager) : undefined
  const askOnce = escalation ? processManagerAskOnceState(manager) : undefined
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
  return {
    ...managerHeadView(run),
    ...(state === 'looking'
      ? { status: { state, text: PROCESS_MANAGER_STATUS_LOOKING } }
      : state === 'waiting'
        ? { status: { state, text: processManagerWaitingText(manager?.turn?.waitingOn ?? []) } }
        : hold
          ? {
              status: {
                state: 'holding' as const,
                text: PROCESS_MANAGER_STATUS_HOLDING(processManagerDependencyUntil(hold.dependsOn)),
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
            parkedAt: escalation.parkedAt,
            answers: escalation.answers ?? [],
            ...(escalation.moreTries ? { moreTries: escalation.moreTries } : {}),
            ...(escalation.recommendedChoice
              ? { recommendedChoice: escalation.recommendedChoice }
              : {}),
            ...(escalation.hostAnswers ? { hostAnswers: true as const } : {}),
            ...(askOnce ? { askOnce } : {}),
          },
        }
      : {}),
    ...(preRead ? { preRead: { summary: preRead.summary, items: preRead.items } } : {}),
    ...(hold ? { waits: processManagerWaitRows(run, now) } : {}),
  }
}
