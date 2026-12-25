import type { ProcessParkChoice } from 'thefactory-tools/types'

/** The tools' rules for a stop's choices, answered with a run's own `offered` where it names some. */
export function offeredChoices<T extends { processRunParkChoices: (run: never) => unknown }>(
  actual: T,
): T {
  return {
    ...actual,
    processRunParkChoices: (run: { offered?: ProcessParkChoice[] }) =>
      run.offered ?? actual.processRunParkChoices(run as never),
  }
}
