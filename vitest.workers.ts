import os from 'node:os'

/**
 * How many workers a test suite starts by default: as many as its memory
 * budget holds, `suiteMemoryMb` (or `VITEST_MEMORY_MB`), never more than a
 * quarter of the machine's memory, divided by what one of its workers uses
 * at its peak, `workerMemoryMb` (or `VITEST_WORKER_MEMORY_MB`), as measured
 * with `scripts/measure-test-run.mjs`; within one and the machine's cores.
 *
 * It is the suite's `maxWorkers`, so `--maxWorkers` on the command line and
 * `VITEST_MAX_FORKS` (which project checks set from the machine's
 * test-memory budget) both still override it.
 */
export function memoryCappedWorkers({
  suiteMemoryMb,
  workerMemoryMb,
}: {
  suiteMemoryMb: number
  workerMemoryMb: number
}): number {
  const budget = Math.min(
    positiveEnv('VITEST_MEMORY_MB') ?? suiteMemoryMb,
    Math.floor(os.totalmem() / 1048576 / 4),
  )
  const perWorker = positiveEnv('VITEST_WORKER_MEMORY_MB') ?? workerMemoryMb
  const cores = Math.max(1, os.availableParallelism())
  return Math.max(1, Math.min(Math.floor(budget / perWorker), cores))
}

function positiveEnv(name: string): number | undefined {
  const value = Number.parseInt(process.env[name] ?? '', 10)
  return Number.isFinite(value) && value > 0 ? value : undefined
}
