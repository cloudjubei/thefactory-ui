import { describe, expect, it, vi } from 'vitest'
import type { SignInSessionState } from 'thefactory-tools/types'
import {
  pastedAddressOf,
  signInBrowserApi,
  signInBrowserSessionOf,
  signInEndedNotice,
  signInPageOf,
  signInReturnCloses,
  signInReturnOf,
  signInSessionChangeOf,
  signInSessionView,
  signInTabFate,
} from './signInSession'
import {
  SIGN_IN_BROWSER_CONTEXT,
  SIGN_IN_SESSION_TEXT as TEXT,
  SIGN_IN_STREAM_SCOPE,
} from './signInSessionConstants'
import type { SignInSessionsApi } from './signInSessionTypes'

const PAGE: SignInSessionState = {
  id: 's1',
  kind: 'recording-site',
  subject: 'loom',
  title: 'Sign in to Loom',
  status: 'open',
  surface: { kind: 'browser' },
  startedAt: '2026-11-26T10:00:00.000Z',
  expiresAt: '2026-11-26T10:15:00.000Z',
}
const PROMPT: SignInSessionState = {
  ...PAGE,
  id: 's2',
  kind: 'cli',
  subject: 'some-tool',
  title: 'Sign in to Some Tool',
  surface: {
    kind: 'prompt',
    message: 'Open the link, then paste the code.',
    url: 'https://auth.example/device',
    input: { label: 'Code', secret: true },
  },
}

const CHOICES = [
  { label: 'Starter', answer: '1' },
  { label: 'Pro', answer: '2' },
]

describe('signInSessionChangeOf', () => {
  it('reads the session an event tells, a page’s and a prompt’s', () => {
    expect(signInSessionChangeOf({ session: PAGE })).toEqual(PAGE)
    expect(signInSessionChangeOf({ session: PROMPT })).toEqual(PROMPT)
    expect(signInSessionChangeOf({ session: { ...PAGE, status: 'failed', error: 'why' } })).toEqual(
      { ...PAGE, status: 'failed', error: 'why' },
    )
  })

  it('reads a prompt’s code to copy', () => {
    const told = {
      ...PROMPT,
      surface: { kind: 'prompt' as const, url: 'https://a.example', code: 'AB-12' },
    }
    expect(signInSessionChangeOf({ session: told })).toEqual(told)
    expect(
      signInSessionChangeOf({ session: { ...PROMPT, surface: { kind: 'prompt', code: 7 } } })
        ?.surface,
    ).toEqual({ kind: 'prompt' })
  })

  it('reads the label of a prompt’s other way to finish, and drops one that is not a label', () => {
    const told = { ...PROMPT, surface: { ...PROMPT.surface, alternative: 'Use a code instead' } }
    expect(signInSessionChangeOf({ session: told })).toEqual(told)
    for (const alternative of [4, '']) {
      expect(
        signInSessionChangeOf({
          session: { ...PROMPT, surface: { ...PROMPT.surface, alternative } },
        }),
      ).toEqual(PROMPT)
    }
  })

  it.each([
    [
      'as they are told',
      { label: 'Which?', choices: CHOICES },
      { label: 'Which?', choices: CHOICES },
    ],
    [
      'without what is no choice',
      { label: 'Which?', choices: [{ label: 'Pro' }, null, 'Pro', { ...CHOICES[1], extra: 1 }] },
      { label: 'Which?', choices: [CHOICES[1]] },
    ],
    [
      'as a field when none is one',
      { label: 'Which?', choices: [{ label: 'Pro' }] },
      { label: 'Which?' },
    ],
    ['as a field when they are no list', { label: 'Which?', choices: 'Pro' }, { label: 'Which?' }],
  ])('reads the choices a prompt offers, %s', (_how, input, read) => {
    const surface = { kind: 'prompt', problem: 'Not taken.', input }
    expect(signInSessionChangeOf({ session: { ...PROMPT, surface } })?.surface).toEqual({
      kind: 'prompt',
      problem: 'Not taken.',
      input: read,
    })
  })

  it('keeps a field that is only the way back as one', () => {
    const surface = {
      kind: 'prompt' as const,
      url: 'https://a.example',
      input: { label: 'Address', fallback: true },
    }
    expect(signInSessionChangeOf({ session: { ...PROMPT, surface } })?.surface).toEqual(surface)
  })

  it('reads a prompt with nothing shown yet', () => {
    expect(signInSessionChangeOf({ session: { ...PROMPT, surface: { kind: 'prompt' } } })).toEqual({
      ...PROMPT,
      surface: { kind: 'prompt' },
    })
  })

  it('keeps only what a session carries', () => {
    const told = {
      session: { ...PROMPT, extra: 1, surface: { ...PROMPT.surface, typed: 'secret' } },
    }
    expect(signInSessionChangeOf(told)).toEqual(PROMPT)
  })

  it.each([
    ['nothing', undefined],
    ['no session', {}],
    ['a session that is no object', { session: 'x' }],
    ['no id', { session: { ...PAGE, id: '' } }],
    ['no title', { session: { ...PAGE, title: 4 } }],
    ['an unknown status', { session: { ...PAGE, status: 'paused' } }],
    ['no surface', { session: { ...PAGE, surface: undefined } }],
    ['an unknown surface', { session: { ...PAGE, surface: { kind: 'hologram' } } }],
    ['no kind', { session: { ...PAGE, kind: undefined } }],
    ['no subject', { session: { ...PAGE, subject: undefined } }],
  ])('reads %s as no session', (_what, data) => {
    expect(signInSessionChangeOf(data)).toBeUndefined()
  })
})

describe('signInBrowserSessionOf', () => {
  it('is the session’s page as the remote browser lists a browser of the person’s', () => {
    expect(signInBrowserSessionOf(PAGE)).toEqual({
      sessionId: 's1',
      scope: SIGN_IN_STREAM_SCOPE,
      url: '',
      title: 'Sign in to Loom',
      holder: { kind: 'person' },
      createdAt: Date.parse(PAGE.startedAt),
    })
  })
})

function fakeApi(): SignInSessionsApi {
  return {
    list: vi.fn(async () => []),
    close: vi.fn(async () => {}),
    input: vi.fn(async (id) => ({ sessionId: id, ok: true, url: 'u', title: 't' })),
    resize: vi.fn(async (id) => ({ sessionId: id, ok: true, url: 'u', title: 't' })),
    answer: vi.fn(async () => {}),
    alternative: vi.fn(async () => {}),
    returnLink: vi.fn(async () => {}),
  }
}

describe('signInBrowserApi', () => {
  it('lists the one page, and sends input, size and closing to the session’s own routes', async () => {
    const api = fakeApi()
    const browser = signInBrowserApi(PAGE, api)
    expect(await browser.list(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT)).toEqual([
      signInBrowserSessionOf(PAGE),
    ])
    await browser.input(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', {
      kind: 'text',
      text: 'a',
    })
    expect(api.input).toHaveBeenCalledWith('s1', { kind: 'text', text: 'a' })
    await browser.resize(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', {
      width: 390,
      height: 700,
    })
    expect(api.resize).toHaveBeenCalledWith('s1', { width: 390, height: 700 })
    await browser.close(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1')
    expect(api.close).toHaveBeenCalledWith('s1')
  })

  it('opens no other page, allows no host, records nothing, and takes no picks or marks', async () => {
    const browser = signInBrowserApi(PAGE, fakeApi())
    await expect(
      browser.open(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, { url: 'https://x.example' }),
    ).rejects.toThrow(TEXT.onlyThisPage)
    await expect(
      browser.pick(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', { x: 1, y: 1 }),
    ).rejects.toThrow(TEXT.onlyThisPage)
    await expect(
      browser.mark(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', {
        x: 1,
        y: 1,
        width: 9,
        height: 9,
      }),
    ).rejects.toThrow(TEXT.onlyThisPage)
    await expect(
      browser.allowHost(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, { host: 'localhost:3000' }),
    ).rejects.toThrow(TEXT.onlyThisPage)
    await expect(
      browser.startRecording(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', {}),
    ).rejects.toThrow(TEXT.onlyThisPage)
    await expect(
      browser.stopRecording(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1'),
    ).rejects.toThrow(TEXT.onlyThisPage)
  })
})

describe('signInBrowserApi input order', () => {
  const key = (text: string) => ({ kind: 'text' as const, text })
  const send = (
    browser: ReturnType<typeof signInBrowserApi>,
    input: Parameters<SignInSessionsApi['input']>[1],
  ) => browser.input(SIGN_IN_STREAM_SCOPE, SIGN_IN_BROWSER_CONTEXT, 's1', input)

  function slowApi() {
    const api = fakeApi()
    const waiting: Array<() => void> = []
    const sent: unknown[] = []
    api.input = vi.fn(async (id, input) => {
      sent.push(input)
      await new Promise<void>((resolve) => waiting.push(resolve))
      return { sessionId: id, ok: true, url: 'u', title: 't' }
    })
    const settle = async () => {
      await Promise.resolve()
      await Promise.resolve()
    }
    return { api, sent, release: () => waiting.shift()?.(), settle }
  }

  it('sends one input at a time, in the order typed, so a password arrives as typed', async () => {
    const { api, sent, release, settle } = slowApi()
    const browser = signInBrowserApi(PAGE, api)
    const first = send(browser, key('p'))
    const enter = send(browser, { kind: 'key', key: 'Enter' })
    const click = send(browser, { kind: 'click', x: 1, y: 2 })
    await settle()
    expect(sent).toEqual([key('p')])
    release()
    await first
    await settle()
    expect(sent).toEqual([key('p'), { kind: 'key', key: 'Enter' }])
    release()
    await enter
    await settle()
    expect(sent).toHaveLength(3)
    release()
    expect((await click).ok).toBe(true)
  })

  it('sends the letters typed while one is on its way together, in order, each answered', async () => {
    const { api, sent, release, settle } = slowApi()
    const browser = signInBrowserApi(PAGE, api)
    const typed = ['h', 'u', 'n', 't', 'e', 'r'].map((letter) => send(browser, key(letter)))
    const enter = send(browser, { kind: 'key', key: 'Enter' })
    const after = send(browser, key('2'))
    await settle()
    expect(sent).toEqual([key('h')])
    release()
    await settle()
    expect(sent).toEqual([key('h'), key('unter')])
    release()
    await settle()
    release()
    await settle()
    release()
    const results = await Promise.all([...typed, enter, after])
    expect(results.every((result) => result.ok)).toBe(true)
    expect(sent).toEqual([key('h'), key('unter'), { kind: 'key', key: 'Enter' }, key('2')])
  })

  it('carries on after an input the backend refused, which alone hears of it', async () => {
    const api = fakeApi()
    api.input = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ sessionId: 's1', ok: true, url: 'u', title: 't' })
    const browser = signInBrowserApi(PAGE, api)
    const lost = send(browser, key('a'))
    const kept = send(browser, { kind: 'key', key: 'Tab' })
    await expect(lost).rejects.toThrow('offline')
    expect((await kept).ok).toBe(true)
  })
})

describe('signInEndedNotice', () => {
  it('says why a sign-in that did not finish ended, and nothing for one that did or was closed by hand', () => {
    expect(signInEndedNotice({ ...PAGE, status: 'timed-out' })).toBe(TEXT.timedOut)
    expect(signInEndedNotice({ ...PAGE, status: 'failed', error: 'The browser closed.' })).toBe(
      'The browser closed.',
    )
    expect(signInEndedNotice({ ...PAGE, status: 'failed' })).toBe(TEXT.failed)
    expect(signInEndedNotice({ ...PAGE, status: 'finished' })).toBeUndefined()
    expect(signInEndedNotice({ ...PAGE, status: 'closed' })).toBeUndefined()
    expect(signInEndedNotice(PAGE)).toBeUndefined()
  })
})

const OAUTH: SignInSessionState = {
  ...PROMPT,
  id: 's3',
  surface: { kind: 'prompt', url: 'https://auth.example/authorize?state=x' },
}

const withAlternative = (session: SignInSessionState, alternative: string): SignInSessionState => ({
  ...session,
  surface: { ...session.surface, kind: 'prompt', alternative },
})

const snapshot = (shown: SignInSessionState | undefined) => ({
  shown,
  answering: false,
  switching: false,
  error: undefined,
})

describe('signInSessionView', () => {
  it('shows nothing while no session is shown', () => {
    expect(signInSessionView(snapshot(undefined))).toBeUndefined()
  })

  it('shows a recording site’s session as its live page', () => {
    expect(signInSessionView(snapshot(PAGE))).toEqual({
      id: 's1',
      title: 'Sign in to Loom',
      hint: TEXT.closesItself,
      surface: 'browser',
    })
  })

  it('shows a prompt’s message, its page to open again, and the code it asks for as its own step, busy while an answer is on its way', () => {
    expect(
      signInSessionView({ shown: PROMPT, answering: true, switching: false, error: 'Wrong code.' }),
    ).toEqual({
      id: 's2',
      title: 'Sign in to Some Tool',
      hint: TEXT.closesItself,
      surface: 'prompt',
      message: 'Open the link, then paste the code.',
      url: 'https://auth.example/device',
      input: { label: 'Code', secret: true },
      answering: true,
      switching: false,
      error: 'Wrong code.',
    })
  })

  it('offers a field needed only when the browser does not come back as the way back, never as a step', () => {
    const view = signInSessionView(
      snapshot({
        ...PROMPT,
        surface: {
          kind: 'prompt',
          url: 'https://auth.example/authorize?state=x',
          input: { label: 'Paste the address', fallback: true },
        },
      }),
    )
    expect(view?.input).toBeUndefined()
    expect(view?.fallback).toEqual({ kind: 'paste', input: { label: 'Paste the address' } })
  })

  it('shows a way-back field of a prompt with no page as its own step', () => {
    const view = signInSessionView(
      snapshot({
        ...PROMPT,
        surface: { kind: 'prompt', input: { label: 'Address', fallback: true } },
      }),
    )
    expect(view?.input).toEqual({ label: 'Address' })
    expect(view?.fallback).toBeUndefined()
  })

  it('shows the field of a prompt with no page as its own step', () => {
    const view = signInSessionView(
      snapshot({ ...PROMPT, surface: { kind: 'prompt', input: { label: 'Code' } } }),
    )
    expect(view?.input).toEqual({ label: 'Code' })
    expect(view?.fallback).toBeUndefined()
  })

  it('shows a question’s choices, and why the last one was not taken', () => {
    const surface = {
      kind: 'prompt' as const,
      problem: 'Not taken.',
      input: { label: 'Which?', choices: CHOICES },
    }
    const view = signInSessionView(snapshot({ ...PROMPT, surface }))
    expect(view?.input).toEqual({ label: 'Which?', choices: CHOICES })
    expect(view?.problem).toBe('Not taken.')
    expect(view?.message).toBeUndefined()
  })

  it('shows a prompt with nothing yet as starting', () => {
    expect(signInSessionView(snapshot({ ...PROMPT, surface: { kind: 'prompt' } }))).toEqual({
      id: 's2',
      title: 'Sign in to Some Tool',
      hint: TEXT.closesItself,
      surface: 'prompt',
      message: TEXT.starting,
      answering: false,
      switching: false,
    })
  })

  it('opens only a web address, and offers no way back for one it does not open', () => {
    const view = signInSessionView(
      snapshot({ ...PROMPT, surface: { kind: 'prompt', url: 'javascript:alert(1)' } }),
    )
    expect(view?.url).toBeUndefined()
    expect(view?.fallback).toBeUndefined()
  })

  it('shows a code to copy onto the page, and no way back for a page that finishes by itself', () => {
    const shown: SignInSessionState = {
      ...PROMPT,
      surface: {
        kind: 'prompt',
        message: 'Enter this code there.',
        url: 'https://auth.example/device',
        code: 'WDJB-MJHT',
      },
    }
    expect(signInSessionView(snapshot(shown))).toEqual({
      id: 's2',
      title: 'Sign in to Some Tool',
      hint: TEXT.closesItself,
      surface: 'prompt',
      message: 'Enter this code there.',
      url: 'https://auth.example/device',
      code: 'WDJB-MJHT',
      answering: false,
      switching: false,
    })
  })

  it('offers no way back for a page with nothing asked', () => {
    expect(signInSessionView(snapshot(OAUTH))).toEqual({
      id: 's3',
      title: 'Sign in to Some Tool',
      hint: TEXT.closesItself,
      surface: 'prompt',
      url: 'https://auth.example/authorize?state=x',
      answering: false,
      switching: false,
    })
  })

  it('drops a message that only repeats the heading', () => {
    const shown: SignInSessionState = {
      ...OAUTH,
      surface: {
        kind: 'prompt',
        message: ' Finish signing in in your browser. ',
        url: 'https://auth.example/authorize?state=x',
        input: { label: 'Paste the address your browser ended up on', fallback: true },
      },
    }
    expect(signInSessionView(snapshot(shown))).toEqual({
      id: 's3',
      title: 'Sign in to Some Tool',
      hint: TEXT.closesItself,
      surface: 'prompt',
      url: 'https://auth.example/authorize?state=x',
      fallback: { kind: 'paste', input: { label: 'Paste the address your browser ended up on' } },
      answering: false,
      switching: false,
    })
    const noPage = signInSessionView(
      snapshot({
        ...OAUTH,
        surface: { kind: 'prompt', message: 'Finish signing in in your browser' },
      }),
    )
    expect(noPage?.message).toBe('Finish signing in in your browser')
  })

  it('offers the provider’s other way in place of the way-back field, busy while the switch is on its way', () => {
    const view = signInSessionView({
      ...snapshot(
        withAlternative(
          {
            ...PROMPT,
            surface: {
              kind: 'prompt',
              url: 'https://auth.example/authorize?state=x',
              input: { label: 'Paste the address', fallback: true },
            },
          },
          'Use a code instead',
        ),
      ),
      switching: true,
    })
    expect(view?.fallback).toEqual({ kind: 'alternative', label: 'Use a code instead' })
    expect(view?.input).toBeUndefined()
    expect(view?.switching).toBe(true)
    const required = signInSessionView(snapshot(withAlternative(PROMPT, 'Use a code instead')))
    expect(required?.fallback).toEqual({ kind: 'alternative', label: 'Use a code instead' })
    expect(required?.input).toEqual({ label: 'Code', secret: true })
    const noPage = signInSessionView(
      snapshot(
        withAlternative(
          { ...PROMPT, surface: { kind: 'prompt', input: { label: 'Code' } } },
          'Other',
        ),
      ),
    )
    expect(noPage?.fallback).toEqual({ kind: 'alternative', label: 'Other' })
    expect(noPage?.input).toEqual({ label: 'Code' })
  })
})

describe('signInPageOf', () => {
  it('is a prompt’s web page with its code, or nothing', () => {
    expect(signInPageOf(OAUTH)).toEqual({ url: 'https://auth.example/authorize?state=x' })
    expect(
      signInPageOf({ ...OAUTH, surface: { kind: 'prompt', url: 'http://a.example', code: 'AB' } }),
    ).toEqual({ url: 'http://a.example', code: 'AB' })
    expect(signInPageOf(PAGE)).toBeUndefined()
    expect(signInPageOf({ ...OAUTH, surface: { kind: 'prompt' } })).toBeUndefined()
    expect(
      signInPageOf({ ...OAUTH, surface: { kind: 'prompt', url: 'file:///x' } }),
    ).toBeUndefined()
  })
})

describe('signInTabFate', () => {
  it('opens a page, waits on a prompt that has said nothing yet, and drops the rest', () => {
    expect(signInTabFate(OAUTH)).toBe('open')
    expect(signInTabFate({ ...OAUTH, surface: { kind: 'prompt' } })).toBe('wait')
    expect(signInTabFate(PAGE)).toBe('drop')
    expect(signInTabFate({ ...OAUTH, surface: { kind: 'prompt', message: 'Finishing…' } })).toBe(
      'drop',
    )
    expect(signInTabFate({ ...OAUTH, surface: { kind: 'prompt', input: { label: 'Code' } } })).toBe(
      'drop',
    )
    expect(signInTabFate({ ...OAUTH, surface: { kind: 'prompt', code: 'AB' } })).toBe('drop')
    expect(signInTabFate({ ...OAUTH, surface: { kind: 'prompt', url: 'ftp://x' } })).toBe('drop')
  })
})

describe('pastedAddressOf', () => {
  it('is the web address pasted, trimmed', () => {
    expect(pastedAddressOf('  http://localhost:7001/api/v1/cb?code=1&state=2\n')).toBe(
      'http://localhost:7001/api/v1/cb?code=1&state=2',
    )
  })

  it.each([
    ['plain text', 'my password'],
    ['nothing', ''],
    ['another scheme', 'overseer://sign-in'],
    ['two lines', 'https://a.example\nhttps://b.example'],
    ['an unreadable address', 'https://'],
  ])('is nothing for %s', (_what, pasted) => {
    expect(pastedAddressOf(pasted)).toBeUndefined()
  })
})

describe('signInReturnOf', () => {
  it('answers how the sign-in went, and unsent when the backend was not reached', async () => {
    const send = vi.fn(async () => 'signed-in' as const)
    await expect(signInReturnOf(send, 'http://localhost:5173/cb')).resolves.toBe('signed-in')
    expect(send).toHaveBeenCalledWith('http://localhost:5173/cb')
    await expect(
      signInReturnOf(async () => Promise.reject(new Error('down')), 'http://x'),
    ).resolves.toBe('unsent')
  })
})

describe('signInReturnCloses', () => {
  it.each([
    ['signed-in', true],
    ['declined', true],
    ['failed', true],
    ['unmatched', false],
    ['unsent', false],
    ['sending', false],
  ] as const)('closes the tab once %s: %s', (state, closes) => {
    expect(signInReturnCloses(state)).toBe(closes)
  })
})
