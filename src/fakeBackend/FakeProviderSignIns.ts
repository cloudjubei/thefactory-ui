import type { SignInSessionState } from 'thefactory-tools/types'
import type {
  ReadProviderOAuthSetupResponse,
  ReadProviderSignInResponse,
  RedactedProviderConnectionEntry,
  StartProviderOAuthData,
  StartProviderOAuthResponse,
} from '../headless/api/generated/types.gen'
import { FAKE_AWS_SIGN_IN_ENDS, fakeAwsConnection, fakeAwsSignIn } from './fixtures/providerSignIns'

type Refuse = (status: 400 | 409, message: string) => never
type Missing = (message: string) => never

const AWS = 'aws'

type SignIn = ReadProviderSignInResponse & { session: SignInSessionState; renews?: string }

/**
 * The fake's AWS sign-in, kept as a person goes through it: a start opens the
 * prompt whose page opens in the device's own browser, Use a code instead
 * switches it to the code AWS shows, and a code signs in, making the AWS
 * connection or renewing it in place. Sign out removes it. Only AWS signs in
 * here; the other providers stay off, as the fake can finish none of theirs.
 * One per route table, so each fake server starts signed out, or as seeded.
 */
export class FakeProviderSignIns {
  private _aws: RedactedProviderConnectionEntry | undefined
  private readonly _signIns = new Map<string, SignIn>()
  private _next = 1

  constructor(aws?: RedactedProviderConnectionEntry) {
    this._aws = aws
  }

  setup(): ReadProviderOAuthSetupResponse {
    return { github: false, jira: false, slack: false, aws: true }
  }

  connections(): RedactedProviderConnectionEntry[] {
    return this._aws ? [this._aws] : []
  }

  start(
    provider: string,
    body: Partial<StartProviderOAuthData['body']>,
    refuse: Refuse,
  ): StartProviderOAuthResponse {
    if (provider !== AWS) refuse(400, `Sign-in with ${provider} is not configured on this backend.`)
    if (body.connectionId && body.connectionId !== this._aws?.id)
      refuse(400, `No AWS connection '${body.connectionId}' to sign in again.`)
    const open = [...this._signIns.values()].find((s) => s.status === 'waiting')
    if (open) return { signInId: open.signInId, session: open.session }
    const signInId = `fake-aws-sign-in-${this._next++}`
    const signIn: SignIn = {
      signInId,
      status: 'waiting',
      session: fakeAwsSignIn(`fake-sign-in-session-${signInId}`),
      ...(body.connectionId ? { renews: body.connectionId } : {}),
    }
    this._signIns.set(signInId, signIn)
    return { signInId, session: signIn.session }
  }

  read(signInId: string): ReadProviderSignInResponse | undefined {
    const signIn = this._signIns.get(signInId)
    if (!signIn) return undefined
    const { session: _session, renews: _renews, ...report } = signIn
    return report
  }

  sessions(): SignInSessionState[] {
    return [...this._signIns.values()].filter((s) => s.status === 'waiting').map((s) => s.session)
  }

  alternative(sessionId: string, missing: Missing): void {
    const signIn = this._open(sessionId, missing)
    signIn.session = fakeAwsSignIn(sessionId, true)
  }

  answer(sessionId: string, text: string, refuse: Refuse, missing: Missing): { accepted: true } {
    const signIn = this._open(sessionId, missing)
    if (signIn.session.surface.kind !== 'prompt' || !signIn.session.surface.input)
      refuse(409, 'This sign-in asks for nothing to be typed.')
    if (!text.trim()) refuse(400, 'Paste the code AWS shows.')
    this._aws = { ...fakeAwsConnection(FAKE_AWS_SIGN_IN_ENDS), id: signIn.renews ?? 'conn-aws' }
    signIn.status = 'signed-in'
    signIn.connectionId = this._aws.id
    signIn.session = { ...signIn.session, status: 'finished' }
    return { accepted: true }
  }

  close(sessionId: string, missing: Missing): { closed: true } {
    const signIn = this._open(sessionId, missing)
    signIn.status = 'declined'
    signIn.session = { ...signIn.session, status: 'closed' }
    return { closed: true }
  }

  signOut(connectionId: string, missing: Missing): void {
    if (connectionId !== this._aws?.id) missing(`No fake connection '${connectionId}' to remove.`)
    this._aws = undefined
  }

  private _open(sessionId: string, missing: Missing): SignIn {
    const signIn = [...this._signIns.values()].find(
      (s) => s.session.id === sessionId && s.status === 'waiting',
    )
    return signIn ?? missing(`No open sign-in session '${sessionId}'.`)
  }
}
