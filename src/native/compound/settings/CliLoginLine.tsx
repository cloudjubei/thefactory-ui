import { Text, View } from 'react-native'

import { CLI_AGENT_CARD_TEXT } from '../../../headless/utils/cliAgentCardConstants'
import type { CliLoginLineView } from '../../../headless/utils/cliAgentCardTypes'
import type { CliPlanViewInput } from '../../../headless/utils/cliPlanTypes'
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import type { PlanWindowChipView } from '../../../headless/utils/planWindowUsageTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import PlanWindowChip from '../chips/PlanWindowChip'
import LinkedText from '../LinkedText'
import { CliPlanChip } from './CliPlanPanel'

export type CliLoginLineProps = {
  line: CliLoginLineView
  /** The login's plan windows, or why there are none to show. */
  planWindows: PlanWindowChipView | string
  plan: CliPlanViewInput
  /** The image is being rebuilt, so the login cannot be signed in again now. */
  locked: boolean
  onReauthenticate: () => void
}

function SignIn({ line }: { line: CliLoginLineView }) {
  const { theme, status } = useNativeTheme()
  if (!line.signIn) return null
  const good = line.signIn === 'authenticated'
  const words = good ? CLI_AGENT_CARD_TEXT.authenticated : CLI_AGENT_CARD_TEXT.needsReauth
  return (
    <View
      accessible
      accessibilityLabel={words}
      accessibilityHint={line.signInHint}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: nativeRadii.round,
          backgroundColor: good ? status.done.bg : status.stuck.bg,
        }}
      />
      <Text
        style={{
          fontSize: 12,
          fontWeight: good ? '400' : '500',
          color: good ? theme.text.secondary : status.stuck.softFg,
        }}
      >
        {words}
      </Text>
    </View>
  )
}

/** Native peer of web's `CliLoginLine`: one stored login on a collapsed CLI agent card. */
export function CliLoginLine({
  line,
  planWindows,
  plan,
  locked,
  onReauthenticate,
}: CliLoginLineProps) {
  const { theme, status } = useNativeTheme()
  const quiet = { fontSize: 12, color: theme.text.secondary } as const
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <View
        style={{
          minHeight: 44,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          alignContent: 'center',
          columnGap: nativeSpace[3],
          rowGap: nativeSpace[6],
        }}
      >
        <Text style={{ fontSize: 14, color: theme.text.primary }}>{line.name}</Text>
        {line.isDefault ? (
          <View
            style={{
              borderRadius: nativeRadii[1],
              backgroundColor: theme.surface.muted,
              paddingHorizontal: nativeSpace[3],
              paddingVertical: 2,
            }}
          >
            <Text style={{ fontSize: 11, color: theme.text.secondary }}>
              {CLI_AGENT_CARD_TEXT.default}
            </Text>
          </View>
        ) : null}
        <SignIn line={line} />
        {line.canReauthenticate ? (
          <Button
            size="sm"
            variant="success"
            loading={line.starting}
            disabled={locked}
            onPress={onReauthenticate}
            accessibilityLabel={CLI_AGENT_CARD_TEXT.reauthenticate}
            accessibilityHint={CLI_AGENT_CARD_TEXT.reauthenticateHint}
            style={{ minHeight: 44 }}
          >
            {CLI_AGENT_CARD_TEXT.reauthenticate}
          </Button>
        ) : null}
        {line.signingIn ? <Text style={quiet}>{CLI_SIGN_IN_TEXT.signingIn}</Text> : null}
        {typeof planWindows === 'string' ? (
          <Text style={quiet}>{planWindows}</Text>
        ) : (
          <PlanWindowChip view={planWindows} />
        )}
        <CliPlanChip {...plan} />
      </View>
      {line.error ? (
        <LinkedText text={line.error} style={{ fontSize: 12, color: status.stuck.softFg }} />
      ) : null}
    </View>
  )
}
