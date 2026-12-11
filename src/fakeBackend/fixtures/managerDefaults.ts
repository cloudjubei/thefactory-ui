import type { ProcessManagerSettings } from '../../headless/api/generated/types.gen'

const HOUR_MS = 60 * 60 * 1000

/** The manager settings every scope of a fresh fake server has in effect: none set of its own, the built-in ones. */
export const FAKE_MANAGER_DEFAULTS: ProcessManagerSettings = {
  limits: { turns: 20, spendUsd: 10, wallClockMs: 2 * HOUR_MS, questions: 5 },
  autonomy: 'act',
}
