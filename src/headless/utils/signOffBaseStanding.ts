import type { ProcessParkChoice } from 'thefactory-tools/types'

import type { ParkAnswerHolds } from './processParkAnswersTypes'
import {
  SIGN_OFF_APPROVE_HELD,
  SIGN_OFF_BASE_STANDING_COPY,
  SIGN_OFF_BASE_STANDING_TONES,
  SIGN_OFF_PUSHED_COPY,
} from './signOffBaseStandingConstants'
import type {
  SignOffBaseStandingFacts,
  SignOffBaseStandingRow,
  SignOffBaseStandingSource,
  SignOffProofBaseRow,
  SignOffPushedRow,
  SignOffRepoBaseStanding,
} from './signOffBaseStandingTypes'

function pushedRow(
  view: SignOffBaseStandingFacts,
  bringingIn: boolean,
): { pushed: SignOffPushedRow } | Record<string, never> {
  const pushed = view.pushed
  if (!pushed) return {}
  const { label, detail } = pushed.bringIn
  return {
    pushed: {
      text: pushed.text,
      bringIn: {
        label: bringingIn ? SIGN_OFF_PUSHED_COPY.bringingIn : label,
        detail,
        busy: bringingIn,
      },
    },
  }
}

function proofRow(
  view: SignOffBaseStandingFacts,
): { proof: SignOffProofBaseRow } | Record<string, never> {
  const proof = view.proof
  if (!proof) return {}
  return { proof: { text: proof.text, ...(proof.stale ? { stale: proof.stale } : {}) } }
}

/**
 * Where a repo's branch stands against its base, as a sign-off row shows it:
 * the host's badge and sentence, the conflicting files, the approve warning,
 * and "Bring in <base>" while it conflicts, and the commits pushed to its pull
 * request since publish with "Bring them in", and the base its proof ran on,
 * flagged once the base moved on since. `resolving` and `bringingInPushed`
 * show each bring-in on its way at once, before the host answers. An unnamed base reads "the base".
 * `undefined` when the host says
 * nothing of the base. Pure.
 */
export function signOffBaseStandingRow(
  source: SignOffBaseStandingSource,
  repoBaseRef: string,
  resolving: boolean,
  bringingInPushed = false,
): SignOffBaseStandingRow | undefined {
  const view = source.baseStandingView
  if (!view) return undefined
  const copy = SIGN_OFF_BASE_STANDING_COPY
  const baseRef = source.baseStanding?.baseRef || repoBaseRef || copy.theBase
  const files = source.baseStanding?.files ?? []
  if (resolving && view.resolve) {
    return {
      state: view.state,
      badge: { label: copy.bringingIn(baseRef), tone: 'working' },
      text: copy.bringingInText(baseRef),
      files,
      bringIn: { label: copy.bringingIn(baseRef), detail: view.resolve.detail, busy: true },
      ...pushedRow(view, bringingInPushed),
      ...proofRow(view),
    }
  }
  return {
    state: view.state,
    badge: { label: view.badge, tone: SIGN_OFF_BASE_STANDING_TONES[view.state] },
    text: view.text,
    files,
    ...(view.approveWarning ? { approveWarning: view.approveWarning } : {}),
    ...(view.resolve
      ? { bringIn: { label: copy.bringIn(baseRef), detail: view.resolve.detail, busy: false } }
      : {}),
    ...pushedRow(view, bringingInPushed),
    ...proofRow(view),
  }
}

/**
 * Approve held while a repo conflicts with its base, with why and when it
 * comes back, the base named from the standing, else the repo's, and "the
 * base" when the conflicting repos differ in it. None held otherwise. Pure.
 */
export function signOffApproveHolds(repos: readonly SignOffRepoBaseStanding[]): ParkAnswerHolds {
  const conflicting = repos.filter((r) => r.source.baseStandingView?.state === 'conflicts')
  if (conflicting.length === 0) return {}
  const bases = [
    ...new Set(conflicting.map((r) => r.source.baseStanding?.baseRef || r.repoBaseRef || '')),
  ]
  const baseRef = bases.length === 1 && bases[0] ? bases[0] : SIGN_OFF_BASE_STANDING_COPY.theBase
  return { approve: SIGN_OFF_APPROVE_HELD(baseRef) }
}

/**
 * A base standing row beside the sign-off's answers: while an answer brings
 * the base in, the row keeps the facts and leaves the bring-in (unless on its
 * way) and the approve warning to the answers; while Approve is held, its
 * reason stands in for the warning. Pure.
 */
export function signOffBaseRowBesideAnswers(
  row: SignOffBaseStandingRow,
  choices: readonly Pick<ProcessParkChoice, 'choice'>[],
  holds: ParkAnswerHolds,
): SignOffBaseStandingRow {
  const answered = choices.some((c) => c.choice === 'update-base')
  const { approveWarning, bringIn, ...facts } = row
  return {
    ...facts,
    ...(approveWarning && !answered && !holds.approve ? { approveWarning } : {}),
    ...(bringIn && (!answered || bringIn.busy) ? { bringIn } : {}),
  }
}
