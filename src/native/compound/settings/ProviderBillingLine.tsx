import { Pressable, Text, View } from 'react-native'

import { CLI_PLAN_TEXT } from '../../../headless/utils/cliPlanConstants'
import { PROVIDER_BILLING_OPEN } from '../../../headless/utils/providerBillingConstants'
import { useProviderBillingLine } from '../../../headless/hooks/useProviderBillingLine'
import type { ProviderBillingLineView } from '../../../headless/utils/providerBillingTypes'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { ProviderBillingChip } from './ProviderBillingBlock'

/** Native peer of the web `ProviderBillingLine`. */
export function ProviderBillingLine({
  line,
  onOpen,
}: {
  line: ProviderBillingLineView
  /** Opens Usage at its Provider billing block; the link is left out without it. */
  onOpen?: () => void
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[3],
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '600', color: theme.text.secondary }}>
          {CLI_PLAN_TEXT.usageFrom(line.provider)}
        </Text>
        <ProviderBillingChip text={line.stateChip} tone={line.tone} />
      </View>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{line.text}</Text>
      {onOpen ? (
        <Pressable accessibilityRole="link" onPress={onOpen}>
          <Text style={{ fontSize: 12, color: theme.accent.primary }}>{PROVIDER_BILLING_OPEN}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export interface ApiKeyProviderBillingLineProps {
  /** The LLM config (API key) or CLI sign-in whose line it is. */
  credentialId: string
  /** Opens Usage at its Provider billing block; the link is left out without it. */
  onOpen?: () => void
  /** `YYYY-MM-DD`, UTC: the day a stopped key's day is worded against; the clock's when left out. */
  today?: string
}

/**
 * The "Usage from <provider>" line of one credential, reading Usage's provider
 * accounts itself: drop it into an LLM API-key row with the credential's id.
 * Renders nothing until read, and when no account covers the credential.
 */
export function ApiKeyProviderBillingLine({
  credentialId,
  onOpen,
  today,
}: ApiKeyProviderBillingLineProps) {
  const line = useProviderBillingLine(credentialId, today)
  return line ? <ProviderBillingLine line={line} onOpen={onOpen} /> : null
}
