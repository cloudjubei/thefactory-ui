import {
  GIT_CREDENTIAL_TOKEN_COPY as COPY,
  type GitCredentialConnectionOption,
  type GitCredentialTokenChoice,
  type GitCredentialTokenDraft,
} from '../../../headless'
import { withTokenChoice } from '../../../headless/utils/gitCredentialToken'
import { GIT_CREDENTIAL_TOKEN_PLACEHOLDER } from '../../../headless/utils/gitCredentialConstants'
import { SecretInput } from '../SecretInput'
import { NativeSelect } from '../../primitives/NativeSelect'
import SegmentedControl from '../../primitives/SegmentedControl'

export type GitCredentialTokenFieldProps = {
  draft: GitCredentialTokenDraft
  onChange: (draft: GitCredentialTokenDraft) => void
  connections: readonly GitCredentialConnectionOption[]
  /** Why the picked connection cannot lend its token. */
  problem: string | undefined
  /** What the token box says while it is empty: that a stored token is kept, or what to paste. */
  tokenPlaceholder?: string
  /** Show the token the credential holds, when it holds one. */
  onRevealStored?: () => Promise<string>
}

const CHOICES: { value: GitCredentialTokenChoice; label: string }[] = [
  { value: 'own', label: COPY.own },
  { value: 'connection', label: COPY.connection },
]

/**
 * A git credential's Token: Own token, a pasted token, or Connection, a
 * provider connection whose token it uses at each push. Switching to Own token
 * brings the box back empty.
 */
export default function GitCredentialTokenField({
  draft,
  onChange,
  connections,
  problem,
  tokenPlaceholder = GIT_CREDENTIAL_TOKEN_PLACEHOLDER,
  onRevealStored,
}: GitCredentialTokenFieldProps) {
  const listed = connections.some((one) => one.id === draft.connectionId)
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-(--text-primary)">{COPY.label}</span>
      <SegmentedControl
        size="sm"
        ariaLabel={COPY.label}
        value={draft.choice}
        onChange={(choice) => onChange(withTokenChoice(draft, choice as GitCredentialTokenChoice))}
        options={CHOICES}
        className="w-fit"
      />
      {draft.choice === 'own' ? (
        <SecretInput
          aria-label={COPY.tokenField}
          value={draft.token}
          onChange={(e) => onChange({ ...draft, token: e.target.value })}
          placeholder={tokenPlaceholder}
          autoComplete="off"
          spellCheck={false}
          revealConfirmDescription="The token will be visible until you leave this page."
          {...(onRevealStored ? { onReveal: onRevealStored } : {})}
        />
      ) : (
        <NativeSelect
          aria-label={COPY.connectionField}
          value={listed ? draft.connectionId : ''}
          invalid={problem !== undefined}
          onChange={(e) => onChange({ ...draft, connectionId: e.target.value })}
        >
          {!listed ? (
            <option value="" disabled>
              {connections.length > 0 ? COPY.pickConnection : COPY.noConnections}
            </option>
          ) : null}
          {connections.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </NativeSelect>
      )}
      {problem ? (
        <span role="alert" className="text-xs text-(--status-stuck-soft-fg)">
          {problem}
        </span>
      ) : null}
    </div>
  )
}
