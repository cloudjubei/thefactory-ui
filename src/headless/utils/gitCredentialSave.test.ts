import { describe, expect, it } from 'vitest'

import { pendingGitCredential, withGitCredentialEdit } from './gitCredentialSave'

const AT = '2026-12-31T10:00:00.000Z'
const stored = {
  id: 'one',
  name: 'Shop GitHub',
  username: 'shop',
  email: 'shop@example.com',
  host: 'github.com',
  createdAt: AT,
  updatedAt: AT,
  hasToken: true,
  hasRefreshToken: false,
}

describe('withGitCredentialEdit', () => {
  it('shows the fields an edit changes and keeps the rest', () => {
    expect(withGitCredentialEdit(stored, { name: 'Shop work', email: 'work@example.com' })).toEqual(
      { ...stored, name: 'Shop work', email: 'work@example.com' },
    )
  })

  it('keeps the credential as it is for an edit that changes nothing', () => {
    expect(withGitCredentialEdit(stored, {})).toEqual(stored)
  })

  it('takes a picked connection as where the token comes from', () => {
    const empty = { ...stored, hasToken: false }
    expect(withGitCredentialEdit(empty, { tokenConnectionId: 'c-azure' })).toEqual({
      ...stored,
      tokenConnectionId: 'c-azure',
    })
  })

  it('leaves the connection when the edit clears it for a typed token', () => {
    const viaConnection = { ...stored, tokenConnectionId: 'c-azure' }
    expect(withGitCredentialEdit(viaConnection, { token: 'typed', tokenConnectionId: '' })).toEqual(
      stored,
    )
  })

  it('holds a token once one is typed', () => {
    expect(withGitCredentialEdit({ ...stored, hasToken: false }, { token: 'typed' })).toEqual(
      stored,
    )
  })
})

describe('pendingGitCredential', () => {
  it('lists a new credential with its own token as typed', () => {
    expect(
      pendingGitCredential(
        { name: 'Shop GitHub', username: 'shop', email: 'shop@example.com', token: 't' },
        'pending-1',
        AT,
      ),
    ).toEqual({
      id: 'pending-1',
      name: 'Shop GitHub',
      username: 'shop',
      email: 'shop@example.com',
      createdAt: AT,
      updatedAt: AT,
      hasToken: true,
      hasRefreshToken: false,
    })
  })

  it("lists a new credential on a connection's token with its host", () => {
    expect(
      pendingGitCredential(
        {
          name: 'Shop Azure',
          username: 'shop',
          email: 'shop@example.com',
          host: 'dev.azure.com',
          token: '',
          tokenConnectionId: 'c-azure',
        },
        'pending-2',
        AT,
      ),
    ).toEqual({
      id: 'pending-2',
      name: 'Shop Azure',
      username: 'shop',
      email: 'shop@example.com',
      host: 'dev.azure.com',
      tokenConnectionId: 'c-azure',
      createdAt: AT,
      updatedAt: AT,
      hasToken: true,
      hasRefreshToken: false,
    })
  })
})
