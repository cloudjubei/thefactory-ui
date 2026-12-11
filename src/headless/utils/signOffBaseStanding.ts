import {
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
