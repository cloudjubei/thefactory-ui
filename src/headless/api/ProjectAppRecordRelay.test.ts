import { describe, expect, it, vi } from 'vitest'
import {
  PROJECT_APP_RECORD_START_TYPE,
  PROJECT_APP_RECORD_STOP_TYPE,
} from 'thefactory-tools/constants'
import { ProjectAppRecordRelay } from './ProjectAppRecordRelay'
import type { RecorderSink } from '../utils/recorderTypes'

function sinkAt(now: number) {
  const pushed: { stream: string; at: number; entry: unknown }[] = []
  const sink: RecorderSink = {
    now: () => now,
    push: (stream, at, entry) => {
      pushed.push({ stream, at, entry })
    },
  }
  return { sink, pushed }
}

describe('ProjectAppRecordRelay', () => {
  it('offers one source per stream an App page forwards', () => {
    expect(new ProjectAppRecordRelay().sources().map((source) => source.stream)).toEqual([
      'console',
      'network',
      'errors',
    ])
  })

  it('tells each App page shown when the clip began, once, and when it stopped', () => {
    const relay = new ProjectAppRecordRelay()
    const frame = { post: vi.fn() }
    relay.attach(frame)
    const { sink } = sinkAt(5_000)
    const stops = relay.sources().map((source) => source.start(sink))
    expect(frame.post).toHaveBeenCalledTimes(1)
    expect(frame.post).toHaveBeenCalledWith({
      type: PROJECT_APP_RECORD_START_TYPE,
      payload: { startedAt: 5_000 },
    })
    stops.slice(0, 2).forEach((stop) => stop())
    expect(frame.post).toHaveBeenCalledTimes(1)
    stops[2]!()
    expect(frame.post).toHaveBeenLastCalledWith({ type: PROJECT_APP_RECORD_STOP_TYPE })
  })

  it('tells a page shown while the clip runs that it runs', () => {
    const relay = new ProjectAppRecordRelay()
    relay.sources()[0]!.start(sinkAt(7_000).sink)
    const frame = { post: vi.fn() }
    relay.attach(frame)
    expect(frame.post).toHaveBeenCalledWith({
      type: PROJECT_APP_RECORD_START_TYPE,
      payload: { startedAt: 7_000 },
    })
  })

  it('tells a page nothing once it is gone', () => {
    const relay = new ProjectAppRecordRelay()
    const frame = { post: vi.fn() }
    relay.attach(frame)()
    relay.sources()[0]!.start(sinkAt(1).sink)
    expect(frame.post).not.toHaveBeenCalled()
  })

  it('keeps a page that cannot be told about', () => {
    const relay = new ProjectAppRecordRelay()
    relay.attach({
      post: () => {
        throw new Error('gone')
      },
    })
    const frame = { post: vi.fn() }
    relay.attach(frame)
    expect(() => relay.sources()[0]!.start(sinkAt(1).sink)).not.toThrow()
    expect(frame.post).toHaveBeenCalled()
  })

  it('keeps the entries a page sends on the clip’s clock, redacted', () => {
    const relay = new ProjectAppRecordRelay()
    const { sink, pushed } = sinkAt(10_000)
    relay.sources().forEach((source) => source.start(sink))
    expect(
      relay.receive({
        stream: 'console',
        entries: [
          { t: 1_500, level: 'error', text: 'token=abc123' },
          { t: 'bad', level: 'log', text: 'dropped' },
        ],
      }),
    ).toBe(true)
    expect(pushed).toHaveLength(1)
    expect(pushed[0]!.stream).toBe('console')
    expect(pushed[0]!.at).toBe(11_500)
    expect(pushed[0]!.entry).toMatchObject({ level: 'error' })
    expect(JSON.stringify(pushed[0]!.entry)).not.toContain('abc123')
    expect(pushed[0]!.entry).not.toHaveProperty('t')
  })

  it('keeps nothing while no clip runs, or for what is not a batch of entries', () => {
    const relay = new ProjectAppRecordRelay()
    expect(relay.receive({ stream: 'console', entries: [] })).toBe(false)
    relay.sources()[0]!.start(sinkAt(0).sink)
    expect(relay.receive({ stream: 'dom', entries: [] })).toBe(false)
    expect(relay.receive({ stream: 'network', entries: [] })).toBe(false)
  })
})
