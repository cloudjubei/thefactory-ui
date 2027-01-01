import { GIT_CREDENTIAL_TOKEN_COPY as COPY } from './gitCredentialTokenConstants'
import type {
  GitCredentialConnectionOption,
  GitCredentialConnectionState,
  GitCredentialTokenChoice,
  GitCredentialTokenDraft,
  GitCredentialTokenRowView,
} from './gitCredentialTokenTypes'

type ConnectionLike = { id: string; name: string; hasToken: boolean }
type CredentialLike = { name: string; hasToken: boolean; tokenConnectionId?: string }

/** Whether the connection a credential names can lend it a token. Pure. */
export function gitCredentialConnectionState(
  connectionId: string,
  connections: readonly ConnectionLike[],
): GitCredentialConnectionState {
  const connection = connections.find((one) => one.id === connectionId)
  if (!connection) return 'gone'
  return connection.hasToken ? 'works' : 'no-token'
}

/** What a credential's row says of its token: the connection it is from, and why pushes fail. Pure. */
export function gitCredentialTokenRow(
  credential: CredentialLike,
  connections: readonly ConnectionLike[],
): GitCredentialTokenRowView {
  const id = credential.tokenConnectionId
  if (!id) return { line: undefined, problem: undefined }
  const connection = connections.find((one) => one.id === id)
  if (!connection) return { line: COPY.goneRowLine, problem: COPY.goneRow(credential.name) }
  return {
    line: COPY.rowLine(connection.name),
    problem: connection.hasToken ? undefined : COPY.noTokenRow(connection.name, credential.name),
  }
}

/** The Token field a form opens with: the credential's own source, nothing typed. Pure. */
export function gitCredentialTokenDraftOf(
  credential: CredentialLike | undefined,
): GitCredentialTokenDraft {
  const connectionId = credential?.tokenConnectionId ?? ''
  return { choice: connectionId ? 'connection' : 'own', token: '', connectionId }
}

/** The field on the other choice: a token box always comes back empty. Pure. */
export function withTokenChoice(
  draft: GitCredentialTokenDraft,
  choice: GitCredentialTokenChoice,
): GitCredentialTokenDraft {
  return { ...draft, choice, token: '' }
}

/** Why the picked connection cannot lend its token, under the field; nothing when it can. Pure. */
export function gitCredentialTokenFieldProblem(
  draft: GitCredentialTokenDraft,
  connections: readonly ConnectionLike[],
): string | undefined {
  if (draft.choice !== 'connection' || !draft.connectionId) return undefined
  const state = gitCredentialConnectionState(draft.connectionId, connections)
  if (state === 'gone') return COPY.goneField
  if (state === 'no-token') return COPY.noTokenField
  return undefined
}

/**
 * Whether Save may go: a picked connection that holds a token, a typed token,
 * or — `keepsOwnToken` — the token the credential already holds itself. Pure.
 */
export function gitCredentialTokenReady(
  draft: GitCredentialTokenDraft,
  connections: readonly ConnectionLike[],
  keepsOwnToken: boolean,
): boolean {
  if (draft.choice === 'connection') {
    return (
      draft.connectionId !== '' &&
      gitCredentialConnectionState(draft.connectionId, connections) === 'works'
    )
  }
  return draft.token.trim().length > 0 || keepsOwnToken
}

/** The connections the field offers, by name. Pure. */
export function gitCredentialConnectionOptions(
  connections: readonly ConnectionLike[],
): GitCredentialConnectionOption[] {
  return connections
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** What a new credential is saved with for its token. Pure. */
export function gitCredentialTokenCreate(draft: GitCredentialTokenDraft): {
  token: string
  tokenConnectionId?: string
} {
  return draft.choice === 'connection'
    ? { token: '', tokenConnectionId: draft.connectionId }
    : { token: draft.token.trim() }
}

/**
 * What an edit sends for the token: the picked connection; else a typed
 * token, nothing to keep the stored one, and `tokenConnectionId: ''` to leave
 * the connection the credential used. Pure.
 */
export function gitCredentialTokenPatch(
  draft: GitCredentialTokenDraft,
  credential: CredentialLike,
): { token?: string; tokenConnectionId?: string } {
  if (draft.choice === 'connection') return { tokenConnectionId: draft.connectionId }
  const token = draft.token.trim()
  return {
    ...(token ? { token } : {}),
    ...(credential.tokenConnectionId ? { tokenConnectionId: '' } : {}),
  }
}
