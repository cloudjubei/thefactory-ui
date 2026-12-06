import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AppCaptureRequests,
  APP_CAPTURE_TIMEOUT_MS,
  APP_LOCATE_TIMEOUT_MS,
  liveAppCaptureRequest,
} from './appCapture'

describe('AppCaptureRequests', () => {
  afterEach(() => vi.useRealTimers())

  it('requests the live DOM and correlates concurrent object and native JSON answers', async () => {
    const send = vi.fn()
    const capture = new AppCaptureRequests(send)
    const first = capture.captureHtml()
    const second = capture.captureHtml()
    const [one, two] = send.mock.calls.map(([request]) => request)
    expect(one.type).toBe('overseer:capture-html')
    expect(one.id).not.toBe(two.id)
    expect(capture.receive({ overseerBridgeResponse: true, id: 'unrelated', ok: true })).toBe(false)
    capture.receive(
      JSON.stringify({
        overseerBridgeResponse: true,
        id: two.id,
        ok: true,
        result: { html: '<html>current input</html>' },
      }),
    )
    capture.receive({
      overseerBridgeResponse: true,
      id: one.id,
      ok: true,
      result: { html: '<html>current tab</html>' },
    })
    await expect(first).resolves.toBe('<html>current tab</html>')
    await expect(second).resolves.toBe('<html>current input</html>')
  })

  it('rejects missing bridges on a bounded timeout', async () => {
    vi.useFakeTimers()
    const capture = new AppCaptureRequests(() => {})
    const result = expect(capture.captureHtml()).rejects.toThrow('did not answer')
    await vi.advanceTimersByTimeAsync(APP_CAPTURE_TIMEOUT_MS)
    await result
  })

  it('rejects errors, malformed HTML and send failures', async () => {
    const send = vi.fn()
    const capture = new AppCaptureRequests(send)
    for (const answer of [
      { ok: false, error: 'unavailable' },
      { ok: true, result: {} },
      { ok: true, result: { html: '' } },
    ]) {
      const pending = capture.captureHtml()
      capture.receive({ overseerBridgeResponse: true, id: send.mock.lastCall![0].id, ...answer })
      await expect(pending).rejects.toThrow()
    }
    await expect(
      new AppCaptureRequests(() => {
        throw new Error('closed')
      }).captureHtml(),
    ).rejects.toThrow('closed')
    expect(capture.receive('not JSON')).toBe(false)
  })

  it('asks where elements sit now and reads the page it is on', async () => {
    const send = vi.fn()
    const requests = new AppCaptureRequests(send)
    const found = requests.locate(['#save', '#gone'])
    const request = send.mock.lastCall![0]
    expect(request).toEqual({
      type: 'overseer:locate',
      id: request.id,
      payload: { selectors: ['#save', '#gone'] },
    })
    requests.receive(
      JSON.stringify({
        overseerBridgeResponse: true,
        id: request.id,
        ok: true,
        result: {
          title: 'Billing',
          path: '/billing',
          rects: [{ x: 1, y: 2, width: 3, height: 4 }, null],
        },
      }),
    )
    await expect(found).resolves.toEqual({
      title: 'Billing',
      path: '/billing',
      rects: [{ x: 1, y: 2, width: 3, height: 4 }, null],
    })
  })

  it('keeps only usable boxes and text from a locate answer', async () => {
    const send = vi.fn()
    const requests = new AppCaptureRequests(send)
    const found = requests.locate(['a', 'b', 'c', 'd'])
    requests.receive({
      overseerBridgeResponse: true,
      id: send.mock.lastCall![0].id,
      ok: true,
      result: {
        title: 7,
        rects: [
          { x: 1, y: 2, width: 0, height: 4 },
          'box',
          { x: 'a' },
          { x: 0, y: 0, width: 5, height: 5 },
        ],
      },
    })
    await expect(found).resolves.toEqual({
      title: '',
      path: '',
      rects: [null, null, null, { x: 0, y: 0, width: 5, height: 5 }],
    })
  })

  it('rejects a locate the app refuses, answers malformed, or never answers', async () => {
    const send = vi.fn()
    const requests = new AppCaptureRequests(send)
    for (const answer of [
      { ok: false, error: 'unreadable' },
      { ok: true, result: { rects: 'x' } },
      { ok: false },
    ]) {
      const pending = requests.locate([])
      requests.receive({ overseerBridgeResponse: true, id: send.mock.lastCall![0].id, ...answer })
      await expect(pending).rejects.toThrow()
    }
    vi.useFakeTimers()
    const silent = expect(requests.locate([])).rejects.toThrow('did not answer locate')
    await vi.advanceTimersByTimeAsync(APP_LOCATE_TIMEOUT_MS)
    await silent
  })

  it('cancels on remount and never accepts a late response for the next capture', async () => {
    const send = vi.fn()
    const capture = new AppCaptureRequests(send)
    const pending = capture.captureHtml()
    const oldId = send.mock.lastCall![0].id
    capture.cancel()
    await expect(pending).rejects.toThrow('closed or navigated')
    const next = capture.captureHtml()
    expect(
      capture.receive({
        overseerBridgeResponse: true,
        id: oldId,
        ok: true,
        result: { html: 'stale' },
      }),
    ).toBe(false)
    capture.cancel()
    await expect(next).rejects.toThrow()
  })
})

describe('liveAppCaptureRequest', () => {
  it('accepts only nonempty request ids for this project', () => {
    expect(liveAppCaptureRequest({ projectId: 'p', requestId: 'r' }, 'p')).toBe('r')
    for (const raw of [
      null,
      {},
      { projectId: 'other', requestId: 'r' },
      { projectId: 'p', requestId: '' },
      { projectId: 'p', requestId: 1 },
    ]) {
      expect(liveAppCaptureRequest(raw, 'p')).toBeNull()
    }
  })
})
