export const STORY_READINESS_COPY = {
  ready: 'Ready',
  notReady: (count: number): string => `Not ready · ${count}`,
  readyHint:
    'Has a spec, a plan, and acceptance, a plan and context on every feature to work — it can run without planning first.',
  notReadyHint: 'Missing what a run needs — planning fills it in first, or fix it now.',
  heading: 'What it lacks',
  fix: 'Fix these',
  close: 'Close',
  fixFailed: 'The chat to fix this story did not start.',
} as const
