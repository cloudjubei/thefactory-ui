/** The words of what a sign-off carries beside its build: points to try, and targets left out. */
export const SIGNOFF_CARRIED_COPY = {
  tryTitle: 'Try these',
  tryNote: 'Not shown before the sign-off, so not proven. Try them on the build.',
  notProvenTitle: 'Not proven',
  notProvenNote: 'Not shown before the sign-off, and there is no build to try them on.',
  notProven: (point: string): string => `Not proven: ${point}`,
  shown: (subjects: readonly string[]): string => `Shown: ${subjects.join(', ')}`,
  leftOutTitle: 'Left out of the proof',
  leftOutDetail: (at: string, checks: readonly string[]): string =>
    `Already broken on ${at} · ${checks.join(', ')}`,
} as const
