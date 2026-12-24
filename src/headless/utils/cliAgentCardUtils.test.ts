import { describe, expect, it } from 'vitest'

import { CLI_AGENT_CARD_TEXT, CLI_AGENT_NAMES } from './cliAgentCardConstants'
import type { CliLoginLineContext, CliLoginLineLogin } from './cliAgentCardTypes'
import {
  cliAgentCardNotice,
  cliAgentCardOpen,
  cliAgentName,
  cliImageStartErrorsLeft,
  cliLoginLineView,
  withCliAgentCardOpen,
} from './cliAgentCardUtils'
import type { CliImageBuild, CliImageRow } from './cliImageViewTypes'

describe('cliAgentName', () => {
  it('names every CLI in full, and an unknown one by its id', () => {
    expect(Object.keys(CLI_AGENT_NAMES).map(cliAgentName)).toEqual([
      'Claude Code',
      'Cursor Agent',
      'Codex',
      'Antigravity',
    ])
    expect(cliAgentName('new-cli')).toBe('new-cli')
  })
})

describe('which cards are open', () => {
  it('starts every card collapsed', () => {
    expect(cliAgentCardOpen(undefined, 'codex')).toBe(false)
    expect(cliAgentCardOpen({}, 'codex')).toBe(false)
  })

  it('reads one CLI’s own choice, whatever else is saved', () => {
    const saved = { 'claude-code': true, antigravity: false }
    expect(cliAgentCardOpen(saved, 'claude-code')).toBe(true)
    expect(cliAgentCardOpen(saved, 'antigravity')).toBe(false)
    expect(cliAgentCardOpen(saved, 'added-later')).toBe(false)
  })

  it('keeps only the open ones, leaving the others and what was saved alone', () => {
    const saved = { codex: true, 'cursor-agent': true }
    expect(withCliAgentCardOpen(undefined, 'codex', true)).toEqual({ codex: true })
    expect(withCliAgentCardOpen(saved, 'claude-code', true)).toEqual({
      codex: true,
      'cursor-agent': true,
      'claude-code': true,
    })
    expect(withCliAgentCardOpen(saved, 'codex', false)).toEqual({ 'cursor-agent': true })
    expect(withCliAgentCardOpen(saved, 'added-later', false)).toEqual(saved)
    expect(withCliAgentCardOpen(undefined, 'codex', false)).toEqual({})
    expect(saved).toEqual({ codex: true, 'cursor-agent': true })
  })
})

const BUILD: CliImageBuild = {
  updateId: 'u-1',
  cli: 'codex',
  targetVersion: '1.1.0',
  status: 'building',
  startedAt: '2026-12-23T18:00:00.000Z',
  logTail: '',
}

const ROW: CliImageRow = {
  cli: 'codex',
  image: 'cli-codex',
  installed: '1.0.0',
  latest: '1.1.0',
  state: 'update-available',
}

const FAILED: CliImageRow = { ...ROW, update: { ...BUILD, status: 'failed', phase: 'verifying' } }
const none: ReadonlySet<string> = new Set()

describe('cliImageStartErrorsLeft', () => {
  const errors = { codex: 'Docker is off.', antigravity: 'Busy.' }

  it('forgets a refusal once its image is building or up to date, and no other CLI’s', () => {
    for (const state of ['updating', 'up-to-date'] as const) {
      expect(cliImageStartErrorsLeft(errors, [{ ...ROW, state }])).toEqual({ antigravity: 'Busy.' })
    }
  })

  it('keeps the very same refusals while their images still wait for a build', () => {
    const waiting: CliImageRow[] = [
      ROW,
      { ...ROW, cli: 'antigravity', state: 'not-built' },
      { ...ROW, cli: 'claude-code', state: 'up-to-date' },
    ]
    expect(cliImageStartErrorsLeft(errors, waiting)).toBe(errors)
    expect(cliImageStartErrorsLeft(errors, [])).toBe(errors)
    expect(cliImageStartErrorsLeft(errors, [{ ...ROW, state: 'unknown' }])).toBe(errors)
  })
})

describe('cliAgentCardNotice', () => {
  it('says nothing with no image row, or with no build to tell of', () => {
    expect(cliAgentCardNotice(undefined, { watched: none })).toBeUndefined()
    expect(cliAgentCardNotice(ROW, { watched: none })).toBeUndefined()
  })

  it('shows the running build, over a refused start', () => {
    const row: CliImageRow = { ...ROW, state: 'updating', update: BUILD }
    const building = { kind: 'building', update: BUILD }
    expect(cliAgentCardNotice(row, { watched: none })).toEqual(building)
    expect(cliAgentCardNotice(row, { watched: none, startError: 'Busy.' })).toEqual(building)
  })

  it('leaves the busy button to speak for a build with no record yet, whatever ended before it', () => {
    const watched = new Set(['u-1'])
    expect(cliAgentCardNotice({ ...ROW, state: 'updating' }, { watched })).toBeUndefined()
    expect(cliAgentCardNotice({ ...FAILED, state: 'updating' }, { watched })).toBeUndefined()
    expect(
      cliAgentCardNotice(
        { ...ROW, state: 'updating', update: { ...BUILD, status: 'succeeded' } },
        { watched },
      ),
    ).toBeUndefined()
  })

  it('says a build failed, with the failure’s own sentence as why', () => {
    expect(cliAgentCardNotice(FAILED, { watched: none })).toEqual({
      kind: 'failed',
      label: 'Update failed',
      hint: 'Update to 1.1.0 failed at “Verify version” — the previous image is still in use.',
    })
    expect(
      cliAgentCardNotice({ ...ROW, update: { ...BUILD, status: 'failed' } }, { watched: none }),
    ).toMatchObject({
      kind: 'failed',
      hint: 'Update to 1.1.0 failed — the previous image is still in use.',
    })
  })

  it('says so on an image that was never built too', () => {
    const { installed: _none, ...missing } = FAILED
    expect(cliAgentCardNotice({ ...missing, state: 'not-built' }, { watched: none })).toMatchObject(
      { kind: 'failed', label: 'Update failed' },
    )
  })

  it('gives a refused start’s reason, over an older failure and with no row at all', () => {
    const refused = { kind: 'failed', label: 'Update failed', hint: 'Docker is off.' }
    const context = { watched: none, startError: 'Docker is off.' }
    expect(cliAgentCardNotice(ROW, context)).toEqual(refused)
    expect(cliAgentCardNotice(FAILED, context)).toEqual(refused)
    expect(cliAgentCardNotice(undefined, context)).toEqual(refused)
  })

  it('drops an earlier refusal once the image was updated some other way', () => {
    const refused = { startError: 'Docker is off.' }
    const { update: _none, ...plain } = { ...ROW, state: 'up-to-date' as const, update: undefined }
    const done: CliImageRow = { ...plain, update: { ...BUILD, status: 'succeeded' } }
    const busy: CliImageRow = { ...done, state: 'updating' }
    expect(cliAgentCardNotice(plain, { watched: none, ...refused })).toBeUndefined()
    expect(cliAgentCardNotice(done, { watched: none, ...refused })).toBeUndefined()
    expect(cliAgentCardNotice(done, { watched: new Set(['u-1']), ...refused })).toMatchObject({
      kind: 'updated',
    })
    expect(cliAgentCardNotice(busy, { watched: none, ...refused })).toBeUndefined()
  })

  it('confirms only a build it saw running', () => {
    const done: CliImageRow = {
      ...ROW,
      state: 'up-to-date',
      installed: '1.1.1',
      update: { ...BUILD, status: 'succeeded', installedAfter: '1.1.1' },
    }
    expect(cliAgentCardNotice(done, { watched: none })).toBeUndefined()
    expect(cliAgentCardNotice(done, { watched: new Set(['u-0']) })).toBeUndefined()
    expect(cliAgentCardNotice(done, { watched: new Set(['u-0', 'u-1']) })).toEqual({
      kind: 'updated',
      label: 'Updated to 1.1.1',
    })
  })
})

const CHECKED = { checkedAt: '2026-12-23T18:00:00.000Z', source: 'probe' } as const
const OK: CliLoginLineLogin = {
  id: 'home',
  name: 'Home',
  authStatus: { authenticated: true, ...CHECKED },
}
const STALE: CliLoginLineLogin = {
  id: 'work',
  name: 'Work',
  authStatus: { authenticated: false, ...CHECKED },
}
const idle = { pending: undefined, starting: false, error: undefined }
const pendingOn = (credentialId: string | undefined, starting: boolean) => ({
  pending: { cli: 'codex' as const, label: 'x', ...(credentialId ? { credentialId } : {}) },
  starting,
  error: undefined,
})
const context = (over: Partial<CliLoginLineContext> = {}): CliLoginLineContext => ({
  loginCount: 1,
  reauth: idle,
  reauthPressed: null,
  ...over,
})

describe('cliLoginLineView', () => {
  it('says nothing of the sign-in for a login never checked', () => {
    expect(cliLoginLineView({ id: 'new', name: 'New' }, context())).toEqual({
      name: 'New',
      isDefault: false,
      canReauthenticate: false,
      starting: false,
      signingIn: false,
    })
  })

  it('offers Re-authenticate only where the sign-in is no longer good', () => {
    expect(cliLoginLineView(OK, context())).toMatchObject({
      signIn: 'authenticated',
      canReauthenticate: false,
    })
    expect(cliLoginLineView(OK, context()).signInHint).toBeUndefined()
    expect(cliLoginLineView(STALE, context())).toMatchObject({
      signIn: 'needs-reauth',
      signInHint: CLI_AGENT_CARD_TEXT.needsReauthHint,
      canReauthenticate: true,
    })
    const told = { ...STALE, authStatus: { ...STALE.authStatus!, message: 'Token expired.' } }
    expect(cliLoginLineView(told, context()).signInHint).toBe('Token expired.')
  })

  it('marks the default only where another login of the CLI could be it', () => {
    const isDefault = (login: CliLoginLineLogin, loginCount: number, activeCredentialId?: string) =>
      cliLoginLineView(login, context({ loginCount, activeCredentialId })).isDefault
    expect(isDefault(OK, 1, 'home')).toBe(false)
    expect(isDefault(OK, 2, 'home')).toBe(true)
    expect(isDefault(STALE, 2, 'home')).toBe(false)
    expect(isDefault(OK, 3, 'a-login-of-another-cli')).toBe(false)
    expect(isDefault(OK, 2)).toBe(false)
  })

  it('follows its own sign-in from the press until it ends, and no other login’s', () => {
    const line = (login: CliLoginLineLogin, on: string | undefined, starting: boolean) => {
      const view = cliLoginLineView(login, context({ reauth: pendingOn(on, starting) }))
      return [view.starting, view.signingIn, view.canReauthenticate]
    }
    expect(line(STALE, 'work', true)).toEqual([true, false, true])
    expect(line(STALE, 'work', false)).toEqual([false, true, true])
    expect(line(STALE, 'home', false)).toEqual([false, false, true])
    expect(line(STALE, undefined, true)).toEqual([false, false, true])
    expect(line(OK, 'home', false)).toEqual([false, true, false])
  })

  it('says why a sign-in failed under the login it was pressed on only', () => {
    const failed = context({ reauth: { ...idle, error: 'Closed.' }, reauthPressed: 'work' })
    expect(cliLoginLineView(STALE, failed).error).toBe('Closed.')
    expect(cliLoginLineView(OK, failed)).not.toHaveProperty('error')
    expect(cliLoginLineView(STALE, context({ reauthPressed: 'work' }))).not.toHaveProperty('error')
  })
})
