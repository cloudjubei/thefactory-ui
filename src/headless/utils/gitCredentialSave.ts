import type {
  GetGitCredentialResponse,
  GitCredentialCreateInput,
  GitCredentialEditInput,
} from '../api/generated'

/** A stored credential as an edit leaves it, shown before the backend has saved it. Pure. */
export function withGitCredentialEdit(
  credential: GetGitCredentialResponse,
  patch: GitCredentialEditInput,
): GetGitCredentialResponse {
  const { tokenConnectionId: _previous, ...rest } = credential
  const tokenConnectionId =
    patch.tokenConnectionId === undefined ? credential.tokenConnectionId : patch.tokenConnectionId
  return {
    ...rest,
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.username !== undefined ? { username: patch.username } : {}),
    ...(patch.email !== undefined ? { email: patch.email } : {}),
    ...(patch.host !== undefined ? { host: patch.host } : {}),
    ...(tokenConnectionId ? { tokenConnectionId } : {}),
    hasToken: credential.hasToken || Boolean(patch.token) || Boolean(patch.tokenConnectionId),
  }
}

/** A new credential as its row shows while the backend saves it. Pure. */
export function pendingGitCredential(
  input: GitCredentialCreateInput,
  id: string,
  at: string,
): GetGitCredentialResponse {
  return {
    id,
    name: input.name,
    username: input.username,
    email: input.email,
    ...(input.host !== undefined ? { host: input.host } : {}),
    ...(input.tokenConnectionId ? { tokenConnectionId: input.tokenConnectionId } : {}),
    createdAt: at,
    updatedAt: at,
    hasToken: Boolean(input.token) || Boolean(input.tokenConnectionId),
    hasRefreshToken: false,
  }
}
