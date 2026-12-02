import { PROVIDER_SIGN_IN_COPY, PROVIDER_SIGN_INS } from './providerSignInConstants'
import type { ProviderOAuthStartBody } from './providerConnectionFormTypes'
import type {
  AwsIdentity,
  ProviderSignInConnection,
  ProviderSignInSpec,
  ProviderSignInView,
} from './providerSignInTypes'

const AWS_ARN = /^arn:aws[a-z-]*:(?:iam|sts)::(\d{12}):(.+)$/

/** A provider signed in to as the person, or `undefined` for one that is not. */
export function providerSignInSpec(provider: string): ProviderSignInSpec | undefined {
  return Object.hasOwn(PROVIDER_SIGN_INS, provider) ? PROVIDER_SIGN_INS[provider] : undefined
}

/** The connections a ticket list shows: every one but a provider signed in to as the person. */
export function withoutProviderSignIns<C extends { provider: string }>(
  connections: readonly C[],
): C[] {
  return connections.filter((connection) => !providerSignInSpec(connection.provider))
}

/** The providers signed in to as the person a connections list shows: set up on the backend, or held. */
export function providerSignInsShown(
  setup: Readonly<Record<string, boolean>>,
  connections: readonly { provider: string }[],
): string[] {
  return Object.keys(PROVIDER_SIGN_INS).filter(
    (provider) =>
      (Object.hasOwn(setup, provider) && setup[provider] === true) ||
      connections.some((connection) => connection.provider === provider),
  )
}

/** Who an AWS ARN names: its user, role session or root, and its account. */
export function awsIdentityOf(arn: string): AwsIdentity | undefined {
  const match = AWS_ARN.exec(arn.trim())
  if (!match) return undefined
  const [, account = '', resource = ''] = match
  const name = resource.split('/').filter(Boolean).at(-1)
  return name ? { name, account } : undefined
}

/** Who a connection is signed in as: name and account where it reads them, else what it holds. */
export function providerSignInWho(connection: ProviderSignInConnection): string | undefined {
  const session = connection.config?.loginSession
  const identity = session ? awsIdentityOf(session) : undefined
  if (identity) return `${identity.name} · ${identity.account}`
  return session || connection.username || connection.config?.accountId || undefined
}

/** A moment as the device's clock shows it, 24-hour: `23:41`. */
export function clockOf(iso: string): string {
  const at = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(at.getHours())}:${pad(at.getMinutes())}`
}

/** Whether a connection's sign-in session is over: one with no end never is. */
export function hasSignInEnded(connection: ProviderSignInConnection, now: number): boolean {
  const ends = connection.signInEndsAt ? Date.parse(connection.signInEndsAt) : NaN
  return Number.isFinite(ends) && ends <= now
}

/** A provider's connection: the one changed last, when there are several. */
export function providerSignInConnectionOf<C extends ProviderSignInConnection>(
  connections: readonly C[],
  provider: string,
): C | undefined {
  return connections
    .filter((connection) => connection.provider === provider)
    .reduce<
      C | undefined
    >((last, connection) => (!last || connection.updatedAt > last.updatedAt ? connection : last), undefined)
}

/** Where a provider's sign-in stands at `now`, and the line its row shows. Pure. */
export function providerSignInView(
  connections: readonly ProviderSignInConnection[],
  provider: string,
  now: number,
): ProviderSignInView {
  const connection = providerSignInConnectionOf(connections, provider)
  if (!connection) return { kind: 'signed-out', line: PROVIDER_SIGN_IN_COPY.notSignedIn }
  const who = providerSignInWho(connection)
  const ended = hasSignInEnded(connection, now)
  const when = ended
    ? PROVIDER_SIGN_IN_COPY.sessionEnded
    : connection.signInEndsAt
      ? PROVIDER_SIGN_IN_COPY.sessionEnds(clockOf(connection.signInEndsAt))
      : undefined
  const line = [who, when].filter(Boolean).join(' · ')
  return { kind: ended ? 'ended' : 'signed-in', connectionId: connection.id, line }
}

/** Whether the person has to sign in before what waits on the provider can go on. */
export function needsProviderSignIn(view: ProviderSignInView): boolean {
  return view.kind !== 'signed-in'
}

/** What a sign-in sends: an ended one is signed in again in place; a region where one is asked for. */
export function providerSignInStartBody(
  spec: ProviderSignInSpec,
  view: ProviderSignInView,
  region?: string,
): ProviderOAuthStartBody {
  const trimmed = region?.trim()
  return {
    name: spec.name,
    ...(view.kind === 'signed-out' ? {} : { connectionId: view.connectionId }),
    ...(trimmed ? { region: trimmed } : {}),
  }
}
