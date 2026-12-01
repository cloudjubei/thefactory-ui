import { extractErrorMessage, type ProcessRun } from '../api'
import { PROCESS_LAUNCH_COPY } from '../utils/processLaunchFormConstants'
import type { ProcessLaunchStart } from '../utils/processRunLaunchGrantTypes'

const starts = new Map<string, ProcessLaunchStart>()
const flights = new Map<string, Promise<ProcessRun>>()
const listeners = new Map<string, Set<() => void>>()

function put(key: string, start: ProcessLaunchStart | undefined): void {
  if (start) starts.set(key, start)
  else starts.delete(key)
  listeners.get(key)?.forEach((listener) => listener())
}

/**
 * The launches started from a page, by where they start, outside any one
 * screen: the form closes the moment Start run is pressed, and the page it
 * opened from shows the launch on its way, then opens the run, or opens the
 * form again with why it was refused. One launch at a time per place: pressing
 * again while one is on its way answers that same launch.
 */
export const processLaunchStarts = {
  read: (key: string): ProcessLaunchStart | undefined => starts.get(key),
  start(key: string, processId: string, send: () => Promise<ProcessRun>): Promise<ProcessRun> {
    const flying = flights.get(key)
    if (flying) return flying
    put(key, { processId })
    const flight = send()
      .then((run) => {
        put(key, undefined)
        return run
      })
      .catch((err: unknown) => {
        put(key, { processId, error: extractErrorMessage(err, PROCESS_LAUNCH_COPY.refused) })
        throw err
      })
      .finally(() => flights.delete(key))
    flights.set(key, flight)
    return flight
  },
  dismiss(key: string): void {
    if (flights.has(key) || !starts.has(key)) return
    put(key, undefined)
  },
  listen(key: string, listener: () => void): () => void {
    const own = listeners.get(key) ?? new Set()
    own.add(listener)
    listeners.set(key, own)
    return () => {
      own.delete(listener)
      if (own.size === 0) listeners.delete(key)
    }
  },
}
