import { describe, expect, it } from 'vitest'
import type { SignInSessionState } from 'thefactory-tools/types'
import { FakeProviderSignIns } from './FakeProviderSignIns'
import {
  FAKE_AWS_ENDED_CONNECTION,
  FAKE_AWS_LOGIN_SESSION,
  FAKE_AWS_SIGN_IN_ENDS,
} from './fixtures/providerSignIns'

class Stopped extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const refuse = (status: 400 | 404 | 409, message: string): never => {
  throw new Stopped(status, message)
}

const missing = (message: string): never => {
  throw new Stopped(404, message)
}

const stopped = (work: () => unknown) => {
  try {
    work()
  } catch (err) {
    if (err instanceof Stopped) return err.status
    throw err
  }
  throw new Error('Not stopped.')
}

const stateOf = (session: SignInSessionState) =>
  new URL(session.surface.kind === 'prompt' ? (session.surface.url ?? '') : '').searchParams.get(
    'state',
  )

describe('FakeProviderSignIns', () => {
  it('offers AWS sign-in alone, and starts signed out', () => {
    const fake = new FakeProviderSignIns()
    expect(fake.setup()).toEqual({ github: false, jira: false, slack: false, aws: true })
    expect(fake.connections()).toEqual([])
    expect(fake.sessions()).toEqual([])
    expect(stopped(() => fake.start('github', { name: 'GitHub' }, refuse))).toBe(400)
  })

  it('opens the AWS prompt in the device’s own browser, with a code as the other way', () => {
    const fake = new FakeProviderSignIns()
    const { signInId, session } = fake.start('aws', { name: 'AWS', region: 'eu-west-2' }, refuse)
    expect(session).toMatchObject({
      kind: 'provider-connection',
      subject: 'aws',
      status: 'open',
      surface: {
        kind: 'prompt',
        message: 'Finish signing in in your browser.',
        url: expect.stringMatching(/^https:\/\//),
        alternative: 'Use a code instead',
      },
    })
    expect(session.surface).not.toHaveProperty('input')
    expect(fake.read(signInId)).toEqual({ signInId, status: 'waiting' })
    expect(fake.sessions()).toEqual([session])
    expect(fake.start('aws', { name: 'AWS' }, refuse)).toEqual({ signInId, session })
  })

  it('switches to the code AWS shows, and signs in with it', () => {
    const fake = new FakeProviderSignIns()
    const { signInId, session } = fake.start('aws', { name: 'AWS' }, refuse)
    expect(stopped(() => fake.answer(session.id, 'code', refuse, missing))).toBe(409)
    fake.alternative(session.id, refuse, missing)
    expect(fake.sessions()[0]!.surface).toEqual({
      kind: 'prompt',
      message: 'Sign in to AWS in any browser, then paste the code AWS shows.',
      url: expect.stringMatching(/^https:\/\//),
      input: { label: 'Code from AWS' },
    })
    expect(stopped(() => fake.answer(session.id, '  ', refuse, missing))).toBe(400)
    expect(fake.answer(session.id, 'ABCD-1234', refuse, missing)).toEqual({ accepted: true })
    expect(fake.read(signInId)).toEqual({ signInId, status: 'signed-in', connectionId: 'conn-aws' })
    expect(fake.sessions()).toEqual([])
    expect(fake.connections()).toEqual([
      expect.objectContaining({
        id: 'conn-aws',
        provider: 'aws',
        signInEndsAt: FAKE_AWS_SIGN_IN_ENDS,
        config: expect.objectContaining({ loginSession: FAKE_AWS_LOGIN_SESSION }),
      }),
    ])
    expect(stopped(() => fake.alternative(session.id, refuse, missing))).toBe(404)
  })

  it('signs an ended session in again in place, and refuses a connection it does not hold', () => {
    const fake = new FakeProviderSignIns(FAKE_AWS_ENDED_CONNECTION)
    expect(stopped(() => fake.start('aws', { name: 'AWS', connectionId: 'other' }, refuse))).toBe(
      400,
    )
    const { session } = fake.start('aws', { name: 'AWS', connectionId: 'conn-aws' }, refuse)
    fake.alternative(session.id, refuse, missing)
    fake.answer(session.id, 'ABCD-1234', refuse, missing)
    expect(fake.connections()).toEqual([
      expect.objectContaining({ id: 'conn-aws', signInEndsAt: FAKE_AWS_SIGN_IN_ENDS }),
    ])
  })

  it('closes a sign-in as declined', () => {
    const fake = new FakeProviderSignIns()
    const { signInId, session } = fake.start('aws', { name: 'AWS' }, refuse)
    expect(fake.close(session.id, missing)).toEqual({ closed: true })
    expect(fake.read(signInId)).toEqual({ signInId, status: 'declined' })
    expect(fake.read('missing')).toBeUndefined()
    expect(stopped(() => fake.close(session.id, missing))).toBe(404)
  })

  it('offers no other way once switched to the code', () => {
    const fake = new FakeProviderSignIns()
    const { session } = fake.start('aws', { name: 'AWS' }, refuse)
    fake.alternative(session.id, refuse, missing)
    expect(stopped(() => fake.alternative(session.id, refuse, missing))).toBe(409)
  })

  it('signs in from the address a browser came back to, matched by its state', () => {
    const fake = new FakeProviderSignIns()
    const { signInId, session } = fake.start('aws', { name: 'AWS' }, refuse)
    const state = stateOf(session)
    expect(fake.returned(`http://localhost:5173/sign-in?code=abc&state=${state}`)).toBe('signed-in')
    expect(fake.read(signInId)).toEqual({ signInId, status: 'signed-in', connectionId: 'conn-aws' })
    expect(fake.sessions()).toEqual([])
    expect(fake.connections()).toEqual([expect.objectContaining({ id: 'conn-aws' })])
    expect(fake.returned(`http://localhost:5173/sign-in?code=abc&state=${state}`)).toBeUndefined()
  })

  it('declines a sign-in whose browser came back with no code, closing its session', () => {
    const fake = new FakeProviderSignIns()
    const { signInId, session } = fake.start('aws', { name: 'AWS' }, refuse)
    const address = `http://localhost:5173/sign-in?error=access_denied&state=${stateOf(session)}`
    expect(fake.returned(address)).toBe('declined')
    expect(fake.read(signInId)).toEqual({ signInId, status: 'declined' })
    expect(fake.sessions()).toEqual([])
    expect(fake.connections()).toEqual([])
  })

  it('matches no sign-in to an address without an open one’s state', () => {
    const fake = new FakeProviderSignIns()
    fake.start('aws', { name: 'AWS' }, refuse)
    expect(fake.returned('http://localhost:5173/sign-in?code=abc&state=other')).toBeUndefined()
    expect(fake.returned('http://localhost:5173/sign-in?code=abc')).toBeUndefined()
    expect(fake.returned('not an address')).toBeUndefined()
    expect(fake.sessions()).toHaveLength(1)
  })

  it('takes a return link that is the app’s own, for an open session only', () => {
    const fake = new FakeProviderSignIns()
    const { session } = fake.start('aws', { name: 'AWS' }, refuse)
    fake.returnLink(session.id, 'overseer://sign-in', refuse, missing)
    fake.returnLink(session.id, 'thefactory-overseer://sign-in', refuse, missing)
    expect(
      stopped(() => fake.returnLink(session.id, 'https://example.com/back', refuse, missing)),
    ).toBe(400)
    expect(stopped(() => fake.returnLink(session.id, 'overseer', refuse, missing))).toBe(400)
    expect(stopped(() => fake.returnLink('missing', 'overseer://sign-in', refuse, missing))).toBe(
      404,
    )
  })

  it('signs out of the connection it holds, and 404s any other', () => {
    const fake = new FakeProviderSignIns(FAKE_AWS_ENDED_CONNECTION)
    expect(stopped(() => fake.signOut('conn-jira', missing))).toBe(404)
    fake.signOut('conn-aws', missing)
    expect(fake.connections()).toEqual([])
  })
})
