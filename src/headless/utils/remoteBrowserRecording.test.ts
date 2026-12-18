import { describe, expect, it } from 'vitest'
import { REMOTE_BROWSER_RECORDING_IDLE } from './remoteBrowserConstants'
import {
  remoteBrowserBarRecording,
  remoteBrowserLocalRefusalOf,
  remoteBrowserRecordingCapped,
  remoteBrowserRecordingNotice,
  remoteBrowserRecordingPill,
} from './remoteBrowserRecording'

const START = Date.parse('2026-12-12T14:02:00.000Z')
const recording = {
  ...REMOTE_BROWSER_RECORDING_IDLE,
  phase: 'recording' as const,
  sessionId: 's',
  startedAtMs: START,
}

describe('remoteBrowserRecordingPill', () => {
  it('shows the time run of the cap while recording', () => {
    expect(remoteBrowserRecordingPill(recording, START + 134_000)).toEqual({
      elapsed: '2:14',
      cap: 'of 10:00',
      warn: false,
      progress: 134 / 600,
    })
  })

  it('turns amber and counts down in the last minute, and never runs past the cap', () => {
    expect(remoteBrowserRecordingPill(recording, START + 552_000)).toMatchObject({
      elapsed: '9:12',
      cap: '0:48 left',
      warn: true,
    })
    expect(remoteBrowserRecordingPill(recording, START + 700_000)).toMatchObject({
      elapsed: '10:00',
      progress: 1,
    })
    expect(remoteBrowserRecordingPill(recording, START - 5_000)).toMatchObject({ elapsed: '0:00' })
  })

  it('is nothing while not recording', () => {
    expect(remoteBrowserRecordingPill(REMOTE_BROWSER_RECORDING_IDLE, START)).toBeNull()
  })
})

describe('remoteBrowserRecordingNotice', () => {
  it('says a recording stopped by itself at its cap', () => {
    expect(remoteBrowserRecordingNotice({ ...REMOTE_BROWSER_RECORDING_IDLE, capped: true })).toBe(
      'Stopped at 10:00, the longest a recording runs.',
    )
    expect(remoteBrowserRecordingNotice(REMOTE_BROWSER_RECORDING_IDLE)).toBeNull()
    expect(remoteBrowserRecordingNotice({ ...recording, capped: true })).toBeNull()
  })
})

describe('remoteBrowserRecordingCapped', () => {
  it('counts a clip that ran to within a second of the cap as stopped by itself', () => {
    expect(remoteBrowserRecordingCapped(599.4, 600)).toBe(true)
    expect(remoteBrowserRecordingCapped(134, 600)).toBe(false)
  })
})

describe('remoteBrowserLocalRefusalOf', () => {
  it('reads the host of a refused local address', () => {
    expect(
      remoteBrowserLocalRefusalOf({
        isAxiosError: true,
        response: {
          status: 400,
          data: { error: 'x', code: 'localAddress', host: 'localhost:3000' },
        },
      }),
    ).toEqual({ host: 'localhost:3000' })
  })

  it('is nothing for any other failure', () => {
    expect(
      remoteBrowserLocalRefusalOf({ response: { status: 400, data: { error: 'x' } } }),
    ).toBeNull()
    expect(
      remoteBrowserLocalRefusalOf({ response: { data: { code: 'localAddress', host: 3 } } }),
    ).toBeNull()
    expect(remoteBrowserLocalRefusalOf(new Error('x'))).toBeNull()
    expect(remoteBrowserLocalRefusalOf(null)).toBeNull()
  })
})

describe('remoteBrowserBarRecording', () => {
  const idle = { ...REMOTE_BROWSER_RECORDING_IDLE }

  it('offers Record while a page is shown and none records', () => {
    const start = () => {}
    expect(
      remoteBrowserBarRecording({ shownId: 's', recording: idle, localAddress: null }, start),
    ).toEqual({
      onRecord: start,
    })
  })

  it('offers nothing with no page shown or while one records', () => {
    expect(
      remoteBrowserBarRecording({ shownId: null, recording: idle, localAddress: null }, () => {}),
    ).toEqual({})
    expect(
      remoteBrowserBarRecording({ shownId: 's', recording, localAddress: null }, () => {}),
    ).toEqual({})
  })

  it('says why the last recording stopped by itself, beside Record', () => {
    const start = () => {}
    expect(
      remoteBrowserBarRecording(
        { shownId: 's', recording: { ...idle, capped: true }, localAddress: null },
        start,
      ),
    ).toEqual({ onRecord: start, notice: 'Stopped at 10:00, the longest a recording runs.' })
  })

  it('offers no Record while a local address waits to be allowed', () => {
    const asked = { host: '192.168.1.20:8080', url: 'http://192.168.1.20:8080/' }
    expect(
      remoteBrowserBarRecording({ shownId: 's', recording: idle, localAddress: asked }, () => {}),
    ).toEqual({})
  })
})
