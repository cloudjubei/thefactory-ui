import {
  SIGN_OFF_BASE_STANDING_COPY,
  SIGN_OFF_BASE_STANDING_TONES,
} from './signOffBaseStandingConstants'
import type { SignOffBaseStandingRow, SignOffBaseStandingSource } from './signOffBaseStandingTypes'

/**
 * Where a repo's branch stands against its base, as a sign-off row shows it:
 * the host's badge and sentence, the conflicting files, the approve warning,
 * and "Bring in <base>" while it conflicts. `resolving` shows the bring-in on
 * its way at once, before the host answers. An unnamed base reads "the base".
 * `undefined` when the host says
 * nothing of the base. Pure.
 */
export function signOffBaseStandingRow(
  source: SignOffBaseStandingSource,
  repoBaseRef: string,
  resolving: boolean,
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
  }
}
