import { describe, expect, it } from 'vitest'
import {
  npmConnectionBody,
  npmSignInBody,
  npmSignInRegistryProblem,
  npmConnectionDraftOf,
  npmConnectionDraftProblem,
  npmConnectionEditPatch,
  npmConnectionRowLines,
  npmRegistryHost,
} from './npmConnection'

const T0 = Date.UTC(2026, 11, 9, 9, 0, 0)
const MIN = 60_000

describe('npmRegistryHost', () => {
  it('names the public registry when none is set, else the registry’s host', () => {
    expect(npmRegistryHost(undefined)).toBe('registry.npmjs.org')
    expect(npmRegistryHost('  ')).toBe('registry.npmjs.org')
    expect(npmRegistryHost('https://npm.acme.dev/repo/')).toBe('npm.acme.dev')
    expect(npmRegistryHost('not a url')).toBe('not a url')
  })
})

describe('npmConnectionDraftProblem', () => {
  it('needs a token, and a registry only as an http url', () => {
    expect(npmConnectionDraftProblem({ token: '', registry: '' })).toBe(
      'An npm connection needs an access token.',
    )
    expect(npmConnectionDraftProblem({ token: 'npm_x', registry: 'ftp://r' })).toBe(
      '"ftp://r" is not an http or https registry url.',
    )
    expect(npmConnectionDraftProblem({ token: 'npm_x', registry: '' })).toBeUndefined()
    expect(
      npmConnectionDraftProblem({ token: 'npm_x', registry: 'https://npm.acme.dev' }),
    ).toBeUndefined()
  })

  it('takes an edit without a new token, keeping the one held', () => {
    expect(
      npmConnectionDraftProblem({ token: '', registry: '' }, { editing: true }),
    ).toBeUndefined()
    expect(npmConnectionDraftProblem({ token: '', registry: 'nope' }, { editing: true })).toContain(
      '"nope"',
    )
  })
})

describe('npmConnectionBody', () => {
  it('stores the token, the registry only when given, named by it, used by whom it starts with', () => {
    expect(npmConnectionBody({ token: ' npm_abc ', registry: ' ' }, undefined)).toEqual({
      provider: 'npm',
      name: 'npm',
      token: 'npm_abc',
    })
    expect(
      npmConnectionBody(
        { token: 'npm_abc', registry: ' https://npm.acme.dev/ ' },
        { groupIds: ['g1'] },
      ),
    ).toEqual({
      provider: 'npm',
      name: 'npm · npm.acme.dev',
      token: 'npm_abc',
      baseUrl: 'https://npm.acme.dev/',
      scope: { groupIds: ['g1'] },
    })
  })
})

describe('npmSignInBody', () => {
  it('signs in to the registry typed, named by it, used by whom it starts with', () => {
    expect(npmSignInBody(' ', undefined)).toEqual({ name: 'npm' })
    expect(npmSignInBody(' https://npm.acme.dev/ ', { groupIds: ['g1'] })).toEqual({
      name: 'npm · npm.acme.dev',
      registry: 'https://npm.acme.dev/',
      scope: { groupIds: ['g1'] },
    })
  })
})

describe('npmSignInRegistryProblem', () => {
  it('lets an empty or http registry sign in, and says why another cannot', () => {
    expect(npmSignInRegistryProblem('')).toBeUndefined()
    expect(npmSignInRegistryProblem('https://npm.acme.dev')).toBeUndefined()
    expect(npmSignInRegistryProblem('ftp://npm.acme.dev')).toBe(
      '"ftp://npm.acme.dev" is not an http or https registry url.',
    )
  })
})

describe('npmConnectionDraftOf and npmConnectionEditPatch', () => {
  it('opens an edit on the registry held and an empty token', () => {
    expect(npmConnectionDraftOf({ baseUrl: 'https://npm.acme.dev' })).toEqual({
      token: '',
      registry: 'https://npm.acme.dev',
    })
    expect(npmConnectionDraftOf({})).toEqual({ token: '', registry: '' })
  })

  it('sends a new token only when typed, and the registry as typed, renaming for it', () => {
    expect(npmConnectionEditPatch({ token: '', registry: '' })).toEqual({
      name: 'npm',
      baseUrl: '',
    })
    expect(npmConnectionEditPatch({ token: ' npm_new ', registry: 'https://r.dev' })).toEqual({
      name: 'npm · r.dev',
      token: 'npm_new',
      baseUrl: 'https://r.dev',
    })
  })
})

describe('npmConnectionRowLines', () => {
  const conn = { baseUrl: undefined }

  it('shows the registry until checked', () => {
    expect(npmConnectionRowLines(conn, undefined, T0)).toEqual({ line: 'registry.npmjs.org' })
  })

  it('shows who the token signs in as and when it was checked', () => {
    expect(
      npmConnectionRowLines(
        conn,
        { state: 'done', result: { ok: true, username: 'kc' }, at: T0 - 2 * MIN },
        T0,
      ),
    ).toEqual({ line: 'Signed in as kc · registry.npmjs.org · checked 2 minutes ago' })
  })

  it('says what the registry answered when it refused, and that it is checking', () => {
    expect(
      npmConnectionRowLines(
        { baseUrl: 'https://npm.acme.dev' },
        {
          state: 'done',
          result: { ok: false, error: 'The registry did not take the token.', status: 401 },
          at: T0,
        },
        T0,
      ),
    ).toEqual({
      line: 'npm.acme.dev · checked just now',
      error: 'The registry did not take the token.',
    })
    expect(npmConnectionRowLines(conn, { state: 'checking' }, T0)).toEqual({
      line: 'registry.npmjs.org · checking…',
    })
    expect(npmConnectionRowLines(conn, { state: 'failed', error: 'Could not check.' }, T0)).toEqual(
      { line: 'registry.npmjs.org', error: 'Could not check.' },
    )
  })
})
