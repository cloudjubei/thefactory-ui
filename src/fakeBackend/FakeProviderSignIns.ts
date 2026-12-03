import type { SignInSessionState } from 'thefactory-tools/types'
import type {
  HandOverSignInReturnResponse,
  ReadProviderOAuthSetupResponse,
  ReadProviderSignInResponse,
  RedactedProviderConnectionEntry,
  StartProviderOAuthData,
  StartProviderOAuthResponse,
} from '../headless/api/generated/types.gen'
import { FAKE_SIGN_IN_REFUSED, FAKE_SIGN_IN_RETURN_LINK_PROTOCOLS } from './fakeBackendConstants'
import { FAKE_AWS_SIGN_IN_ENDS, fakeAwsConnection, fakeAwsSignIn } from './fixtures/providerSignIns'

type Refuse = (status: 400 | 404 | 409, message: string) => never
type Missing = (message: string) => never

const AWS = 'aws'

type SignIn = ReadProviderSignInResponse & {
  session: SignInSessionState
  state: string
  renews?: string
}

type SignInOutcome = HandOverSignInReturnResponse['outcome']

/**
 * The fake's AWS sign-in, kept as a person goes through it: a start opens the
 * prompt whose page opens in the device's own browser, Use a code instead
 * switches it to the code AWS shows, and a code signs in, making the AWS
 * connection or renewing it in place. The address the browser came back to,
 * handed over, signs in by its `state` when it carries a code and declines
 * when it does not. Sign out removes it. Only AWS signs in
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
    const signInId = `fake-aws-sign-in-${this._next}`
    const state = `fake-aws-state-${this._next++}`
    const signIn: SignIn = {
      signInId,
      status: 'waiting',
      state,
      session: fakeAwsSignIn(`fake-sign-in-session-${signInId}`, state),
      ...(body.connectionId ? { renews: body.connectionId } : {}),
    }
    this._signIns.set(signInId, signIn)
    return { signInId, session: signIn.session }
  }

  read(signInId: string): ReadProviderSignInResponse | undefined {
    const signIn = this._signIns.get(signInId)
    if (!signIn) return undefined
    const { session: _session, state: _state, renews: _renews, ...report } = signIn
    return report
  }

  sessions(): SignInSessionState[] {
    return [...this._signIns.values()].filter((s) => s.status === 'waiting').map((s) => s.session)
  }

  alternative(sessionId: string, refuse: Refuse, missing: Missing): void {
    const signIn = this._open(sessionId, missing)
    if (signIn.session.surface.kind !== 'prompt' || !signIn.session.surface.alternative)
      refuse(409, FAKE_SIGN_IN_REFUSED.noAlternative)
    signIn.session = fakeAwsSignIn(sessionId, signIn.state, true)
  }

  returnLink(sessionId: string, url: string, refuse: Refuse, missing: Missing): void {
    this._open(sessionId, missing)
    const app =
      URL.canParse(url) && FAKE_SIGN_IN_RETURN_LINK_PROTOCOLS.includes(new URL(url).protocol)
    if (!app) refuse(400, FAKE_SIGN_IN_REFUSED.notReturnLink)
  }

  /** How the open sign-in whose `state` the address carries came back; `undefined` when none has it. */
  returned(address: string): SignInOutcome | undefined {
    const text = address.trim()
    if (!URL.canParse(text)) return undefined
    const params = new URL(text).searchParams
    const signIn = [...this._signIns.values()].find(
      (s) => s.status === 'waiting' && s.state === params.get('state'),
    )
    if (!signIn) return undefined
    if (params.get('error') || !params.get('code')) {
      this._decline(signIn)
      return 'declined'
    }
    this._signIn(signIn)
    return 'signed-in'
  }

  answer(sessionId: string, text: string, refuse: Refuse, missing: Missing): { accepted: true } {
    const signIn = this._open(sessionId, missing)
    if (signIn.session.surface.kind !== 'prompt' || !signIn.session.surface.input)
      refuse(409, FAKE_SIGN_IN_REFUSED.takesNoAnswer)
    if (!text.trim()) refuse(400, 'Paste the code AWS shows.')
    this._signIn(signIn)
    return { accepted: true }
  }

  close(sessionId: string, missing: Missing): { closed: true } {
    this._decline(this._open(sessionId, missing))
    return { closed: true }
  }

  signOut(connectionId: string, missing: Missing): void {
    if (connectionId !== this._aws?.id) missing(`No fake connection '${connectionId}' to remove.`)
    this._aws = undefined
  }

  private _signIn(signIn: SignIn): void {
    this._aws = { ...fakeAwsConnection(FAKE_AWS_SIGN_IN_ENDS), id: signIn.renews ?? 'conn-aws' }
    signIn.status = 'signed-in'
    signIn.connectionId = this._aws.id
    signIn.session = { ...signIn.session, status: 'finished' }
  }

  private _decline(signIn: SignIn): void {
    signIn.status = 'declined'
    signIn.session = { ...signIn.session, status: 'closed' }
  }

  private _open(sessionId: string, missing: Missing): SignIn {
    const signIn = [...this._signIns.values()].find(
      (s) => s.session.id === sessionId && s.status === 'waiting',
    )
    return signIn ?? missing(`No open sign-in session '${sessionId}'.`)
  }
}
