import { describe, expect, it } from 'vitest'
import { RECORDING_REDACTED } from 'thefactory-tools/constants'
import {
  bodyTextOf,
  chatRecordingsUrlOf,
  clipMimeTypeOf,
  consoleTextOf,
  cutText,
  headersOf,
  localAddressOf,
  reasonOf,
  recordingManifestOf,
  recordingTimeOf,
  uncapturedInputSelector,
  withoutLocalAddress,
  wsSocketUrlOf,
} from './recorderUtils'
import type { RecorderResult } from './recorderTypes'

describe('clipMimeTypeOf', () => {
  it('takes vp9 when the browser records it', () => {
    expect(clipMimeTypeOf(() => true)).toBe('video/webm;codecs=vp9')
  })

  it('falls back to vp8, then plain webm', () => {
    expect(clipMimeTypeOf((t) => t !== 'video/webm;codecs=vp9')).toBe('video/webm;codecs=vp8')
    expect(clipMimeTypeOf((t) => t === 'video/webm')).toBe('video/webm')
  })

  it('has none when the browser records no webm', () => {
    expect(clipMimeTypeOf(() => false)).toBeUndefined()
  })
})

describe('recordingTimeOf', () => {
  it('counts whole milliseconds from the clip start', () => {
    expect(recordingTimeOf(1_250.6, 1_000)).toBe(251)
  })

  it('puts what happened before the start at 0', () => {
    expect(recordingTimeOf(900, 1_000)).toBe(0)
  })
})

describe('cutText', () => {
  it('keeps a short text', () => {
    expect(cutText('abc', 3)).toBe('abc')
  })

  it('cuts a long one and marks it', () => {
    expect(cutText('abcdef', 3)).toBe('abc…')
  })
})

describe('consoleTextOf', () => {
  it('joins strings, numbers and objects as the console shows them', () => {
    expect(consoleTextOf(['loaded', 3, { a: 1 }, null, undefined])).toBe(
      'loaded 3 {"a":1} null undefined',
    )
  })

  it('names an error by its message', () => {
    expect(consoleTextOf(['failed', new TypeError('bad')])).toBe('failed TypeError: bad')
  })

  it('survives a value that cannot be written as JSON', () => {
    const loop: Record<string, unknown> = {}
    loop.self = loop
    expect(consoleTextOf([loop])).toBe('[object Object]')
  })

  it('cuts a very long line', () => {
    expect(consoleTextOf(['x'.repeat(5_000)])).toHaveLength(2_001)
  })

  it('redacts each object before writing it into a line with text', () => {
    const text = consoleTextOf(['saving settings', { token: { value: 'sk-live-X' }, name: 'a' }])
    expect(text).toBe(`saving settings {"token":"${RECORDING_REDACTED}","name":"a"}`)
  })

  it('redacts an object before cutting it, so no part of a secret is kept', () => {
    const text = consoleTextOf(['user', { name: 'a', password: 'p'.repeat(3_000) }])
    expect(text).toBe(`user {"name":"a","password":"${RECORDING_REDACTED}"}`)
  })

  it('redacts an error message and a text argument', () => {
    expect(consoleTextOf([new Error('GET /x?token=abc'), 'Bearer abc.def'])).toBe(
      `Error: GET /x?token=${RECORDING_REDACTED} Bearer ${RECORDING_REDACTED}`,
    )
  })
})

describe('reasonOf', () => {
  it('reads an error with its stack', () => {
    const error = new Error('boom')
    expect(reasonOf(error)).toEqual({ message: 'boom', stack: error.stack })
  })

  it('reads anything else as text', () => {
    expect(reasonOf('nope')).toEqual({ message: 'nope' })
    expect(reasonOf({ code: 1 })).toEqual({ message: '{"code":1}' })
  })

  it('redacts before cutting: a rejected object, an error message and its stack', () => {
    expect(reasonOf({ code: 1, secret: { value: 's'.repeat(3_000) } })).toEqual({
      message: `{"code":1,"secret":"${RECORDING_REDACTED}"}`,
    })
    const error = new Error('failed ?token=abc')
    error.stack = 'Error: failed ?token=abc\n    at x'
    expect(reasonOf(error)).toEqual({
      message: `failed ?token=${RECORDING_REDACTED}`,
      stack: `Error: failed ?token=${RECORDING_REDACTED}\n    at x`,
    })
  })
})

describe('bodyTextOf', () => {
  it('keeps text as it is and writes anything else as JSON', () => {
    expect(bodyTextOf('raw')).toBe('raw')
    expect(bodyTextOf({ a: 1 })).toBe('{"a":1}')
  })

  it('has none for no body or a binary one', () => {
    expect(bodyTextOf(undefined)).toBeUndefined()
    expect(bodyTextOf(null)).toBeUndefined()
    expect(bodyTextOf(new Blob(['x']))).toBeUndefined()
  })

  it('cuts a long body', () => {
    expect(bodyTextOf('y'.repeat(20_000))).toHaveLength(10_001)
  })

  it('redacts a JSON body before cutting it, so its secrets never survive the cut', () => {
    const body = JSON.stringify({
      apiKey: 'sk-live-SECRET1',
      password: 'hunter2',
      filler: 'x'.repeat(12_000),
    })
    const text = bodyTextOf(body)
    expect(text).toHaveLength(10_001)
    expect(text).not.toContain('sk-live-SECRET1')
    expect(text).not.toContain('hunter2')
    expect(
      text?.startsWith(`{"apiKey":"${RECORDING_REDACTED}","password":"${RECORDING_REDACTED}"`),
    ).toBe(true)
  })

  it('redacts a secret the cut would fall inside, in a text or an object body', () => {
    const filler = 'x'.repeat(9_980)
    const expected = `{"filler":"${filler}","password":"${RECORDING_REDACTED}"}`
    expect(bodyTextOf(JSON.stringify({ filler, password: 'hunter2hunter2hunter2' }))).toBe(
      expected.slice(0, 10_000) + '…',
    )
    expect(bodyTextOf({ filler, password: 'hunter2hunter2hunter2' })).toBe(
      expected.slice(0, 10_000) + '…',
    )
  })

  it('redacts a text body that is no JSON', () => {
    expect(bodyTextOf('grant_type=x&client_secret=abc')).toBe(
      `grant_type=x&client_secret=${RECORDING_REDACTED}`,
    )
  })
})

describe('headersOf', () => {
  it('reads plain headers as text', () => {
    expect(headersOf({ Accept: 'json', 'X-N': 2, skip: undefined })).toEqual({
      Accept: 'json',
      'X-N': '2',
    })
  })

  it('reads headers that write themselves as JSON', () => {
    expect(headersOf({ toJSON: () => ({ a: 'b' }) })).toEqual({ a: 'b' })
  })

  it('has none when there are none', () => {
    expect(headersOf(undefined)).toBeUndefined()
    expect(headersOf({})).toBeUndefined()
  })
})

describe('wsSocketUrlOf', () => {
  it('names the socket without its token', () => {
    expect(wsSocketUrlOf('https://host:7001/')).toBe('wss://host:7001/ws')
    expect(wsSocketUrlOf('http://host')).toBe('ws://host/ws')
  })
})

describe('chatRecordingsUrlOf', () => {
  it('names the chat in the query', () => {
    const context = { type: 'GENERAL', timestamp: 't1' } as const
    expect(chatRecordingsUrlOf(context)).toBe(
      `/api/v1/chat-recordings?context=${encodeURIComponent(JSON.stringify(context))}`,
    )
  })
})

describe('recordingManifestOf', () => {
  const result: RecorderResult = {
    startedAt: '2026-12-09T10:00:00.000Z',
    durationMs: 4_000,
    clip: null,
    streams: {
      console: [{ t: 1, level: 'log', text: 'a' }],
      errors: [],
    },
    truncated: { console: true, errors: false },
  }

  it('lists each stream with its file, count and cut, and the clip', () => {
    const manifest = recordingManifestOf(
      result,
      {
        source: { kind: 'overseer', path: '/assistant', title: 'Assistant' },
        client: { app: 'web', version: '1.0.0' },
      },
      'chat/recording.webm',
    )
    expect(manifest).toEqual({
      v: 1,
      startedAt: '2026-12-09T10:00:00.000Z',
      durationMs: 4_000,
      clip: 'recording.webm',
      source: { kind: 'overseer', path: '/assistant', title: 'Assistant' },
      client: { app: 'web', version: '1.0.0' },
      streams: {
        video: { file: 'recording.webm', count: 1, truncated: false },
        console: { file: 'console.jsonl', count: 1, truncated: true },
        errors: { file: 'errors.jsonl', count: 0, truncated: false },
      },
      ticked: ['video'],
    })
  })

  it('lists no video without a clip, and keeps the ticks asked for', () => {
    const manifest = recordingManifestOf(
      result,
      {
        source: { kind: 'website', url: 'https://x.test/?token=abc' },
        client: { app: 'desktop' },
        ticked: ['console'],
      },
      null,
    )
    expect(manifest.clip).toBeNull()
    expect(manifest.streams.video).toBeUndefined()
    expect(manifest.ticked).toEqual(['console'])
    expect(manifest.source).toEqual({
      kind: 'website',
      url: `https://x.test/?token=${RECORDING_REDACTED}`,
    })
  })
})

describe('uncapturedInputSelector', () => {
  it('names password and file inputs', () => {
    expect(uncapturedInputSelector()).toBe('input[type="password"],input[type="file"]')
  })
})

describe('localAddressOf', () => {
  it('names a page loaded from the disk by its file and folder, with the route shown', () => {
    expect(
      localAddressOf(
        {
          protocol: 'file:',
          href: 'file:///Users/ann/Applications/Overseer.app/r/index.html?x=1#/projects/p',
        },
        '/projects/p',
      ),
    ).toEqual({
      page: 'file:///Users/ann/Applications/Overseer.app/r/index.html',
      folder: 'file:///Users/ann/Applications/Overseer.app/r/',
      route: '/projects/p',
    })
  })

  it('has none for a page served over the network', () => {
    expect(
      localAddressOf(
        { protocol: 'https:', href: 'https://overseer.test/projects/p' },
        '/projects/p',
      ),
    ).toBeNull()
  })
})

describe('withoutLocalAddress', () => {
  const address = {
    page: 'file:///Users/ann/O.app/r/index.html',
    folder: 'file:///Users/ann/O.app/r/',
    route: '/projects/p/stories',
  }

  it('names the page by its route and its files from the app root, deep inside an event', () => {
    const event = {
      type: 4,
      timestamp: 5,
      data: {
        href: 'file:///Users/ann/O.app/r/index.html#/projects/p/stories',
        width: 800,
        nodes: [
          { attributes: { href: 'file:///Users/ann/O.app/r/assets/index.css' } },
          { textContent: 'a{background:url(file:///Users/ann/O.app/r/assets/a.png)}' },
          { attributes: { src: 'file:///Users/ann/O.app/r/index.html' } },
          null,
          true,
        ],
      },
    }
    expect(withoutLocalAddress(event, address)).toEqual({
      type: 4,
      timestamp: 5,
      data: {
        href: '/projects/p/stories',
        width: 800,
        nodes: [
          { attributes: { href: '/assets/index.css' } },
          { textContent: 'a{background:url(/assets/a.png)}' },
          { attributes: { src: '/projects/p/stories' } },
          null,
          true,
        ],
      },
    })
  })

  it('keeps a file that only starts like the page', () => {
    expect(withoutLocalAddress('file:///Users/ann/O.app/r/index.html.map', address)).toBe(
      '/index.html.map',
    )
  })

  it('leaves the event untouched when nothing names the disk', () => {
    const event = { type: 3, data: { source: 2, href: 'https://x.test/a' } }
    expect(withoutLocalAddress(event, address)).toEqual(event)
  })
})
