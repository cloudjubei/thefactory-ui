/** How often a mounted run header reads the scheduler slots again. Its own cadence, matching process delivery's poll. */
export const RUN_SLOTS_POLL_MS = 4000

export const RUN_SLOTS_COPY = {
  chip: 'Run slots',
  /** `working/cap`, copied in shape from the supervisor meter so a change there does not move this chip. */
  count: (working: number, cap: number): string => `${working}/${cap}`,
  /** Between the count and this run's place. */
  join: ' · ',
  /** A planning wait, set apart from a run-slot place. */
  planning: 'planning',
  waitingHeading: 'Waiting for a run slot',
  planningHeading: 'Waiting for a planning slot',
  empty: 'No runs are waiting for a slot.',
  loading: 'Reading run slots…',
  readFailed: 'The run slots could not be read.',
  close: 'Close run slots',
  thisRun: 'This run',
  group: (id: string): string => `Group ${id}`,
  loadingName: 'Run slots, loading',
  unavailableName: 'Run slots, unavailable',
} as const
