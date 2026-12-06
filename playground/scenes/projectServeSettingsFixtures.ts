import {
  SERVE_BUILD_LIMIT_COPY,
  SERVE_BUILD_LIMIT_MINUTE_MS,
  type ServeBuildLimitInherited,
} from 'thefactory-ui/headless'

/**
 * What each serve-settings screen shows once it has settled. Nothing here moves on a timer.
 *
 * Web, no login:
 * - /?scene=project-serve-settings&state=default — Build limit empty, placeholder 30, hint that
 *   blank uses 30 minutes. Save is not available.
 * - &state=edited — 45 is typed and Save is available.
 * - &state=saved — 45 is kept and the line says Saved. Save is not available.
 * - &state=invalid — 0, with "Enter a number of minutes above 0." Save is not available.
 * - &state=save-failed — 45, with "Could not save the build limit. Try again."
 * - &state=main-group — empty, placeholder 20, hint "Blank uses 20 minutes, from the Shop
 *   group's serve stack."
 * - &state=serve-stack — empty, placeholder 25, hint "Blank uses 25 minutes, from this
 *   project's serve stack."
 * - &state=own-over-group — 45 is kept; the hint still says blank uses the Shop group's 20.
 *
 * Native: ?view=project-serve-settings&state= any of the above
 */
export type ServeBuildLimitSceneState = {
  storedMs?: number
  typed?: string
  saved?: boolean
  saving?: boolean
  saveError?: string
  inherited?: ServeBuildLimitInherited
}

const SHOP_GROUP: ServeBuildLimitInherited = {
  ms: 20 * SERVE_BUILD_LIMIT_MINUTE_MS,
  source: 'mainGroup',
  groupTitle: 'Shop',
}

export const SERVE_BUILD_LIMIT_SCENE_STATES: Record<string, ServeBuildLimitSceneState> = {
  default: {},
  edited: { typed: '45' },
  saved: { storedMs: 45 * SERVE_BUILD_LIMIT_MINUTE_MS, saved: true },
  invalid: { typed: '0' },
  'save-failed': { typed: '45', saveError: SERVE_BUILD_LIMIT_COPY.saveFailed },
  'main-group': { inherited: SHOP_GROUP },
  'serve-stack': { inherited: { ms: 25 * SERVE_BUILD_LIMIT_MINUTE_MS, source: 'serveStack' } },
  'own-over-group': { storedMs: 45 * SERVE_BUILD_LIMIT_MINUTE_MS, inherited: SHOP_GROUP },
}
