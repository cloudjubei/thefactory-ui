import { describe, expect, it } from 'vitest'
import {
  awsIdentityOf,
  clockOf,
  hasSignInEnded,
  needsProviderSignIn,
  providerSignInConnectionOf,
  providerSignInSpec,
  providerSignInStartBody,
  providerSignInView,
  providerSignInWho,
  providerSignInsShown,
  withoutProviderSignIns,
} from './providerSignIn'
import { PROVIDER_SIGN_IN_COPY, PROVIDER_SIGN_INS } from './providerSignInConstants'
import type { ProviderSignInConnection } from './providerSignInTypes'

const ENDS = new Date(2026, 11, 1, 23, 41).toISOString()
const BEFORE = Date.parse(ENDS) - 60_000
const AFTER = Date.parse(ENDS) + 60_000
const AWS = PROVIDER_SIGN_INS.aws!

const aws = (over: Partial<ProviderSignInConnection> = {}): ProviderSignInConnection => ({
  id: 'conn-aws',
  provider: 'aws',
  signInEndsAt: ENDS,
  config: {
    region: 'us-east-1',
    loginSession: 'arn:aws:iam::123456789012:user/kamil',
    accountId: '123456789012',
  },
  updatedAt: '2026-12-01T11:41:00.000Z',
  ...over,
})

describe('providerSignInSpec', () => {
  it('names AWS, and no ticket provider', () => {
    expect(providerSignInSpec('aws')).toEqual({ name: 'AWS', action: 'Sign in to AWS' })
    expect(providerSignInSpec('jira')).toBeUndefined()
    expect(providerSignInSpec('toString')).toBeUndefined()
  })
})

describe('withoutProviderSignIns', () => {
  it('leaves a sign-in provider’s connection out of a ticket list, keeping the order', () => {
    const list = [{ provider: 'jira' }, { provider: 'aws' }, { provider: 'github' }]
    expect(withoutProviderSignIns(list)).toEqual([{ provider: 'jira' }, { provider: 'github' }])
  })
})

describe('providerSignInsShown', () => {
  it('lists AWS where the backend signs in to it, or a connection to it is held', () => {
    expect(providerSignInsShown({ aws: true }, [])).toEqual(['aws'])
    expect(providerSignInsShown({ aws: false }, [{ provider: 'aws' }])).toEqual(['aws'])
    expect(providerSignInsShown({ aws: false, jira: true }, [{ provider: 'jira' }])).toEqual([])
    expect(providerSignInsShown({}, [])).toEqual([])
  })
})

describe('awsIdentityOf', () => {
  it.each([
    ['arn:aws:iam::123456789012:user/kamil', { name: 'kamil', account: '123456789012' }],
    ['arn:aws:iam::123456789012:user/team/dev/kamil', { name: 'kamil', account: '123456789012' }],
    [
      'arn:aws:sts::123456789012:assumed-role/Admin/kamil@acme.com',
      { name: 'kamil@acme.com', account: '123456789012' },
    ],
    ['arn:aws:iam::123456789012:root', { name: 'root', account: '123456789012' }],
    ['arn:aws-us-gov:iam::123456789012:user/k', { name: 'k', account: '123456789012' }],
  ])('%s', (arn, identity) => {
    expect(awsIdentityOf(arn)).toEqual(identity)
  })

  it.each([
    '',
    'kamil',
    'arn:aws:s3:::bucket/key',
    'arn:aws:iam::12:user/kamil',
    'arn:aws:iam::123456789012:',
  ])('reads nothing from %j', (arn) => {
    expect(awsIdentityOf(arn)).toBeUndefined()
  })
})

describe('providerSignInWho', () => {
  it('reads the user and account from the session’s ARN', () => {
    expect(providerSignInWho(aws())).toBe('kamil · 123456789012')
  })

  it('shows the session as held when it is no ARN it reads', () => {
    expect(providerSignInWho(aws({ config: { loginSession: 'kamil-session' } }))).toBe(
      'kamil-session',
    )
  })

  it('falls back to the username, then the account', () => {
    expect(providerSignInWho(aws({ config: {}, username: 'kamil' }))).toBe('kamil')
    expect(providerSignInWho(aws({ config: { accountId: '123456789012' } }))).toBe('123456789012')
    expect(providerSignInWho(aws({ config: {} }))).toBeUndefined()
    expect(providerSignInWho({ ...aws(), config: undefined })).toBeUndefined()
  })
})

describe('clockOf', () => {
  it('reads the device’s own clock, 24-hour and padded', () => {
    expect(clockOf(ENDS)).toBe('23:41')
    expect(clockOf(new Date(2026, 11, 2, 7, 5).toISOString())).toBe('07:05')
  })
})

describe('hasSignInEnded', () => {
  it('ends at its end and after, never before', () => {
    expect(hasSignInEnded(aws(), BEFORE)).toBe(false)
    expect(hasSignInEnded(aws(), Date.parse(ENDS))).toBe(true)
    expect(hasSignInEnded(aws(), AFTER)).toBe(true)
  })

  it('never ends one with no end, or one it cannot read', () => {
    expect(hasSignInEnded({ ...aws(), signInEndsAt: undefined }, AFTER)).toBe(false)
    expect(hasSignInEnded(aws({ signInEndsAt: 'soon' }), AFTER)).toBe(false)
  })
})

describe('providerSignInConnectionOf', () => {
  it('takes the provider’s connection changed last', () => {
    const older = aws({ id: 'old', updatedAt: '2026-11-01T00:00:00.000Z' })
    const newer = aws({ id: 'new', updatedAt: '2026-12-01T00:00:00.000Z' })
    const jira = aws({ id: 'jira', provider: 'jira', updatedAt: '2027-01-01T00:00:00.000Z' })
    expect(providerSignInConnectionOf([older, jira, newer], 'aws')?.id).toBe('new')
    expect(providerSignInConnectionOf([newer, older], 'aws')?.id).toBe('new')
    expect(providerSignInConnectionOf([jira], 'aws')).toBeUndefined()
  })
})

describe('providerSignInView', () => {
  it('is signed out with no connection', () => {
    expect(providerSignInView([], 'aws', BEFORE)).toEqual({
      kind: 'signed-out',
      line: PROVIDER_SIGN_IN_COPY.notSignedIn,
    })
  })

  it('says who is signed in and when the session ends', () => {
    expect(providerSignInView([aws()], 'aws', BEFORE)).toEqual({
      kind: 'signed-in',
      connectionId: 'conn-aws',
      line: 'kamil · 123456789012 · Session ends 23:41',
    })
  })

  it('says the session ended once its end has passed', () => {
    expect(providerSignInView([aws()], 'aws', AFTER)).toEqual({
      kind: 'ended',
      connectionId: 'conn-aws',
      line: 'kamil · 123456789012 · Session ended',
    })
  })

  it('leaves out what it does not know', () => {
    const bare = { ...aws({ config: {} }), signInEndsAt: undefined }
    expect(providerSignInView([bare], 'aws', AFTER)).toEqual({
      kind: 'signed-in',
      connectionId: 'conn-aws',
      line: '',
    })
  })
})

describe('needsProviderSignIn', () => {
  it('asks for a sign-in until one is live', () => {
    expect(needsProviderSignIn(providerSignInView([], 'aws', BEFORE))).toBe(true)
    expect(needsProviderSignIn(providerSignInView([aws()], 'aws', AFTER))).toBe(true)
    expect(needsProviderSignIn(providerSignInView([aws()], 'aws', BEFORE))).toBe(false)
  })
})

describe('providerSignInStartBody', () => {
  it('adds a connection with the provider’s name', () => {
    expect(providerSignInStartBody(AWS, providerSignInView([], 'aws', BEFORE))).toEqual({
      name: 'AWS',
    })
  })

  it('signs an ended session in again in place', () => {
    expect(providerSignInStartBody(AWS, providerSignInView([aws()], 'aws', AFTER))).toEqual({
      name: 'AWS',
      connectionId: 'conn-aws',
    })
  })

  it('sends the region asked for, trimmed, and none when blank', () => {
    const view = providerSignInView([], 'aws', BEFORE)
    expect(providerSignInStartBody(AWS, view, ' eu-west-2 ')).toEqual({
      name: 'AWS',
      region: 'eu-west-2',
    })
    expect(providerSignInStartBody(AWS, view, '  ')).toEqual({ name: 'AWS' })
  })
})
