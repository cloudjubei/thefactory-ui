/** Where a git credential's token comes from: one it holds itself, or a provider connection's. */
export type GitCredentialTokenChoice = 'own' | 'connection'

/** How a credential that uses a connection's token stands: it works, the connection is gone, or it holds no token. */
export type GitCredentialConnectionState = 'works' | 'gone' | 'no-token'

/** A connection the Token field offers, by its id and name. */
export type GitCredentialConnectionOption = { id: string; name: string }

/** What a credential's row says of its token: where it comes from, and why pushes fail, if they do. */
export type GitCredentialTokenRowView = {
  line: string | undefined
  problem: string | undefined
}

/** The Token field as the person has it now. */
export type GitCredentialTokenDraft = {
  choice: GitCredentialTokenChoice
  /** A token typed in the Own token box. */
  token: string
  /** The connection picked under Connection; '' when none is. */
  connectionId: string
}
