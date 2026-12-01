import { describe, expect, it, vi } from 'vitest'
import type { ProcessRun } from '../api'

import { PROCESS_LAUNCH_COPY } from '../utils/processLaunchFormConstants'
import { processLaunchStarts } from './processLaunchStarts'

const RUN = { id: 'run-1', scope: { kind: 'group', groupId: 'g' } } as unknown as ProcessRun

function deferred() {
  let resolve: (run: ProcessRun) => void = () => {}
  let reject: (err: unknown) => void = () => {}
  const promise = new Promise<ProcessRun>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

describe('processLaunchStarts', () => {
  it('shows a launch on its way at once, then lets go of it when the run comes back', async () => {
    const heard = vi.fn()
    const stop = processLaunchStarts.listen('group:g', heard)
    const sent = deferred()
    const started = processLaunchStarts.start('group:g', 'survey', () => sent.promise)
    expect(processLaunchStarts.read('group:g')).toEqual({ processId: 'survey' })
    expect(heard).toHaveBeenCalledTimes(1)
    sent.resolve(RUN)
    await expect(started).resolves.toBe(RUN)
    expect(processLaunchStarts.read('group:g')).toBeUndefined()
    expect(heard).toHaveBeenCalledTimes(2)
    stop()
  })

  it('answers a second press with the launch already on its way', async () => {
    const sent = deferred()
    const send = vi.fn(() => sent.promise)
    const first = processLaunchStarts.start('project:p', 'x', send)
    const again = processLaunchStarts.start('project:p', 'other', send)
    expect(again).toBe(first)
    expect(send).toHaveBeenCalledTimes(1)
    expect(processLaunchStarts.read('project:p')).toEqual({ processId: 'x' })
    sent.resolve(RUN)
    await first
    const next = processLaunchStarts.start('project:p', 'x', async () => RUN)
    expect(next).not.toBe(first)
    await next
  })

  it('keeps why a launch was refused until it is let go of', async () => {
    const refused = processLaunchStarts.start('group:h', 'build', async () => {
      throw {
        isAxiosError: true,
        response: { status: 400, data: { error: 'Process "Build" cannot run for a group.' } },
      }
    })
    await expect(refused).rejects.toBeDefined()
    expect(processLaunchStarts.read('group:h')).toEqual({
      processId: 'build',
      error: 'Process "Build" cannot run for a group.',
    })
    processLaunchStarts.dismiss('group:h')
    expect(processLaunchStarts.read('group:h')).toBeUndefined()
  })

  it('says the run did not start when the refusal names no reason', async () => {
    await expect(
      processLaunchStarts.start('group:k', 'build', async () => {
        throw undefined
      }),
    ).rejects.toBeUndefined()
    expect(processLaunchStarts.read('group:k')?.error).toBe(PROCESS_LAUNCH_COPY.refused)
    processLaunchStarts.dismiss('group:k')
  })

  it('does not let go of a launch still on its way, nor tell anyone of nothing', async () => {
    const heard = vi.fn()
    const stop = processLaunchStarts.listen('group:m', heard)
    processLaunchStarts.dismiss('group:m')
    expect(heard).not.toHaveBeenCalled()
    const sent = deferred()
    const started = processLaunchStarts.start('group:m', 'survey', () => sent.promise)
    processLaunchStarts.dismiss('group:m')
    expect(processLaunchStarts.read('group:m')).toEqual({ processId: 'survey' })
    sent.resolve(RUN)
    await started
    stop()
  })

  it('tells only the listeners of that place', async () => {
    const other = vi.fn()
    const stop = processLaunchStarts.listen('group:n', other)
    await processLaunchStarts.start('group:o', 'survey', async () => RUN)
    expect(other).not.toHaveBeenCalled()
    stop()
  })
})
