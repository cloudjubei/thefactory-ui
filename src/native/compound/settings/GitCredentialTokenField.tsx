import { Text, View } from 'react-native'

import {
  GIT_CREDENTIAL_TOKEN_COPY as COPY,
  type GitCredentialConnectionOption,
  type GitCredentialTokenChoice,
  type GitCredentialTokenDraft,
} from '../../../headless'
import { withTokenChoice } from '../../../headless/utils/gitCredentialToken'
import { GIT_CREDENTIAL_TOKEN_PLACEHOLDER } from '../../../headless/utils/gitCredentialConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import SegmentedControl from '../../primitives/SegmentedControl'
import { SecretInput } from '../../primitives/SecretInput'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'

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

/** Native peer of web's `GitCredentialTokenField`: Own token or Connection, with the same words. */
export default function GitCredentialTokenField({
  draft,
  onChange,
  connections,
  problem,
  tokenPlaceholder = GIT_CREDENTIAL_TOKEN_PLACEHOLDER,
  onRevealStored,
}: GitCredentialTokenFieldProps) {
  const { theme, status } = useNativeTheme()
  const listed = connections.some((one) => one.id === draft.connectionId)
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
        {COPY.label}
      </Text>
      <SegmentedControl
        ariaLabel={COPY.label}
        value={draft.choice}
        onChange={(choice) => onChange(withTokenChoice(draft, choice as GitCredentialTokenChoice))}
        options={CHOICES}
        style={{ alignSelf: 'flex-start' }}
      />
      {draft.choice === 'own' ? (
        <SecretInput
          accessibilityLabel={COPY.tokenField}
          value={draft.token}
          onChangeText={(token) => onChange({ ...draft, token })}
          placeholder={tokenPlaceholder}
          revealConfirmDescription="The token will be visible until you leave this screen."
          {...(onRevealStored ? { onReveal: onRevealStored } : {})}
        />
      ) : (
        <Select
          {...(listed ? { value: draft.connectionId } : {})}
          onValueChange={(connectionId) => onChange({ ...draft, connectionId })}
        >
          <SelectTrigger accessibilityLabel={COPY.connectionField}>
            <SelectValue
              placeholder={connections.length > 0 ? COPY.pickConnection : COPY.noConnections}
            />
          </SelectTrigger>
          <SelectContent>
            {connections.map((one) => (
              <SelectItem key={one.id} value={one.id}>
                {one.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {problem ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: status.stuck.softFg }}>
          {problem}
        </Text>
      ) : null}
    </View>
  )
}
