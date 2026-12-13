/** The words of a scope's manager defaults, in the supervisor's drawer. */
export const SCOPE_MANAGER_DEFAULTS_COPY = {
  heading: 'Manager defaults',
  hint: 'Each run started here takes these unless its launch picks otherwise.',
  fallback: 'Fallback',
  fallbackLine: (model: string) => `Out of credits, a run moves to ${model}`,
  noFallback: 'No fallback: a credit stop waits for you',
  clearFallback: 'Clear',
  saveFailed: 'The manager defaults did not change.',
  loadFailed: 'The manager defaults could not be read.',
} as const

/** How long typing in a limit waits before the defaults are saved, in ms. */
export const SCOPE_MANAGER_DEFAULTS_SAVE_DELAY_MS = 600
