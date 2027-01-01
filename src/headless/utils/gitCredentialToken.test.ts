import { describe, expect, it } from 'vitest'

import {
  gitCredentialConnectionOptions,
  gitCredentialConnectionState,
  gitCredentialTokenCreate,
  gitCredentialTokenDraftOf,
  gitCredentialTokenFieldProblem,
  gitCredentialTokenPatch,
  gitCredentialTokenReady,
  gitCredentialTokenRow,
  withTokenChoice,
} from './gitCredentialToken'

const AZURE = { id: 'c-azure', name: 'Shop Azure DevOps', hasToken: true }
const EMPTY = { id: 'c-empty', name: 'Shop GitHub', hasToken: false }
const CONNECTIONS = [AZURE, EMPTY]

const own = { name: 'ShopCredentials', hasToken: true }
const viaAzure = { name: 'ShopCredentials', hasToken: true, tokenConnectionId: 'c-azure' }

describe('gitCredentialConnectionState', () => {
  it('works with a connection that holds a token, else says why not', () => {
    expect(gitCredentialConnectionState('c-azure', CONNECTIONS)).toBe('works')
    expect(gitCredentialConnectionState('c-empty', CONNECTIONS)).toBe('no-token')
    expect(gitCredentialConnectionState('c-gone', CONNECTIONS)).toBe('gone')
  })
})

describe('gitCredentialTokenRow', () => {
  it('says nothing of a credential holding its own token', () => {
    expect(gitCredentialTokenRow(own, CONNECTIONS)).toEqual({ line: undefined, problem: undefined })
  })

  it('names the connection a working credential takes its token from', () => {
    expect(gitCredentialTokenRow(viaAzure, CONNECTIONS)).toEqual({
      line: 'Token from Shop Azure DevOps',
      problem: undefined,
    })
  })

  it('says pushes fail when the connection holds no token or is gone', () => {
    expect(
      gitCredentialTokenRow({ ...viaAzure, tokenConnectionId: 'c-empty' }, CONNECTIONS),
    ).toEqual({
      line: 'Token from Shop GitHub',
      problem: 'Shop GitHub has no token, so pushes with ShopCredentials fail.',
    })
    expect(
      gitCredentialTokenRow({ ...viaAzure, tokenConnectionId: 'c-gone' }, CONNECTIONS),
    ).toEqual({
      line: 'Token from a connection',
      problem: 'Its connection is gone, so pushes with ShopCredentials fail.',
    })
  })
})

describe('the Token field', () => {
  it('starts on the credential’s own source, with no token typed', () => {
    expect(gitCredentialTokenDraftOf(undefined)).toEqual({
      choice: 'own',
      token: '',
      connectionId: '',
    })
    expect(gitCredentialTokenDraftOf(own)).toEqual({ choice: 'own', token: '', connectionId: '' })
    expect(gitCredentialTokenDraftOf(viaAzure)).toEqual({
      choice: 'connection',
      token: '',
      connectionId: 'c-azure',
    })
  })

  it('comes back empty when the person switches to their own token', () => {
    expect(
      withTokenChoice({ choice: 'own', token: 'typed', connectionId: 'c-azure' }, 'connection'),
    ).toEqual({ choice: 'connection', token: '', connectionId: 'c-azure' })
    expect(
      withTokenChoice({ choice: 'connection', token: 'x', connectionId: 'c-azure' }, 'own'),
    ).toEqual({ choice: 'own', token: '', connectionId: 'c-azure' })
  })

  it('says why a picked connection cannot be used, and nothing for one that can or for an own token', () => {
    const picked = (connectionId: string) =>
      gitCredentialTokenFieldProblem({ choice: 'connection', token: '', connectionId }, CONNECTIONS)
    expect(picked('c-azure')).toBeUndefined()
    expect(picked('c-empty')).toBe(
      'This connection has no token. Add one on the connection or use your own.',
    )
    expect(picked('c-gone')).toBe('This connection is gone. Pick another or use your own token.')
    expect(picked('')).toBeUndefined()
    expect(
      gitCredentialTokenFieldProblem(
        { choice: 'own', token: '', connectionId: 'c-gone' },
        CONNECTIONS,
      ),
    ).toBeUndefined()
  })

  it('is ready with a working connection, a typed token, or a token the credential keeps', () => {
    const ready = (draft: Parameters<typeof gitCredentialTokenReady>[0], keeps = false) =>
      gitCredentialTokenReady(draft, CONNECTIONS, keeps)
    expect(ready({ choice: 'connection', token: '', connectionId: 'c-azure' })).toBe(true)
    expect(ready({ choice: 'connection', token: '', connectionId: 'c-empty' })).toBe(false)
    expect(ready({ choice: 'connection', token: '', connectionId: '' })).toBe(false)
    expect(ready({ choice: 'own', token: '  ', connectionId: '' })).toBe(false)
    expect(ready({ choice: 'own', token: 'ghp', connectionId: '' })).toBe(true)
    expect(ready({ choice: 'own', token: '', connectionId: '' }, true)).toBe(true)
  })

  it('offers every connection by name', () => {
    expect(gitCredentialConnectionOptions([EMPTY, AZURE])).toEqual([
      { id: 'c-azure', name: 'Shop Azure DevOps' },
      { id: 'c-empty', name: 'Shop GitHub' },
    ])
  })
})

describe('saving the Token field', () => {
  it('sends the connection, or the typed token, on a new credential', () => {
    expect(
      gitCredentialTokenCreate({ choice: 'connection', token: 'x', connectionId: 'c-azure' }),
    ).toEqual({
      token: '',
      tokenConnectionId: 'c-azure',
    })
    expect(
      gitCredentialTokenCreate({ choice: 'own', token: ' ghp ', connectionId: 'c-azure' }),
    ).toEqual({
      token: 'ghp',
    })
  })

  it('sends the connection, a new token, or nothing to keep the stored one, on an edit', () => {
    expect(
      gitCredentialTokenPatch({ choice: 'connection', token: '', connectionId: 'c-azure' }, own),
    ).toEqual({ tokenConnectionId: 'c-azure' })
    expect(
      gitCredentialTokenPatch({ choice: 'own', token: ' ghp ', connectionId: '' }, own),
    ).toEqual({ token: 'ghp' })
    expect(gitCredentialTokenPatch({ choice: 'own', token: '', connectionId: '' }, own)).toEqual({})
  })

  it('leaves the connection when a credential that used one takes its own token', () => {
    expect(
      gitCredentialTokenPatch({ choice: 'own', token: 'ghp', connectionId: 'c-azure' }, viaAzure),
    ).toEqual({ token: 'ghp', tokenConnectionId: '' })
  })
})
