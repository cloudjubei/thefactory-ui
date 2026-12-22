import { useState } from 'react'
import { Text, View } from 'react-native'

import type { UseProviderBilling } from '../../../headless/hooks/useProviderBilling'
import { PROVIDER_BILLING_TEXT } from '../../../headless/utils/providerBillingConstants'
import type { ProviderBillingRowView } from '../../../headless/utils/providerBillingTypes'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme, type NativeThemeValue } from '../../hooks/useNativeTheme'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { SecretInput } from '../../primitives/SecretInput'
import { chipPillStyle, chipPillTextStyle } from '../chips/pillStyles'

/** The dot colour of a provider account's key state. */
export function providerBillingDot(
  tone: ProviderBillingRowView['tone'],
  { theme, status }: Pick<NativeThemeValue, 'theme' | 'status'>,
): string {
  return {
    muted: theme.text.muted,
    info: status.running.bg,
    stuck: status.stuck.bg,
    done: status.done.softFg,
  }[tone]
}

/** A chip with its state dot. */
export function ProviderBillingChip({
  text,
  tone,
}: {
  text: string
  tone?: ProviderBillingRowView['tone']
}) {
  const native = useNativeTheme()
  return (
    <View style={chipPillStyle(native.theme)}>
      {tone ? (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: providerBillingDot(tone, native),
          }}
        />
      ) : null}
      <Text style={chipPillTextStyle(native.theme)}>{text}</Text>
    </View>
  )
}

function ProviderRow({
  row,
  pulling,
  error,
  onSave,
  onPull,
  onRemove,
}: {
  row: ProviderBillingRowView
  pulling: boolean
  error?: string
  onSave: (key: string) => void
  onPull: () => void
  onRemove: () => void
}) {
  const { theme, status } = useNativeTheme()
  const [key, setKey] = useState('')
  const save = () => {
    if (!key.trim() || row.saving) return
    onSave(key.trim())
    setKey('')
  }
  const small = { fontSize: 12, color: theme.text.secondary }
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border.subtle,
        borderRadius: nativeRadii[3],
        backgroundColor: theme.surface.raised,
        padding: nativeSpace[5],
        gap: nativeSpace[4],
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: nativeSpace[3],
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text.primary }}>
          {row.name}
        </Text>
        <ProviderBillingChip text={row.covers} />
        <ProviderBillingChip text={row.stateChip} tone={row.tone} />
      </View>
      <Text style={small}>{row.figures}</Text>
      {row.askKey ? (
        <>
          <Field label={row.keyLabel} hint={row.hint}>
            <SecretInput
              size="sm"
              accessibilityLabel={row.keyLabel}
              value={row.saving ? PROVIDER_BILLING_TEXT.masked : key}
              disabled={row.saving}
              placeholder={row.placeholder}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setKey}
              onSubmitEditing={save}
            />
          </Field>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpace[3] }}>
            <Button size="sm" disabled={row.saving || !key.trim()} onPress={save}>
              {row.saveLabel}
            </Button>
            {row.canRemove ? (
              <Button size="sm" variant="outline" onPress={onRemove}>
                {PROVIDER_BILLING_TEXT.removeKey}
              </Button>
            ) : null}
          </View>
          <Text
            style={{
              fontSize: 12,
              color: row.noteTone === 'stuck' ? status.stuck.softFg : theme.text.secondary,
            }}
          >
            {row.note}
          </Text>
        </>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: nativeSpace[3],
          }}
        >
          <Text style={small}>{row.pulled}</Text>
          <Button size="sm" variant="outline" loading={pulling} onPress={onPull}>
            {PROVIDER_BILLING_TEXT.pullNow}
          </Button>
          <Button size="sm" variant="outline" onPress={onRemove}>
            {PROVIDER_BILLING_TEXT.removeKey}
          </Button>
        </View>
      )}
      {error ? <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{error}</Text> : null}
    </View>
  )
}

/** Native peer of the web `ProviderBillingBlock`, on the same headless rows. */
export function ProviderBillingBlock({
  billing,
}: {
  billing: Pick<UseProviderBilling, 'rows' | 'pulling' | 'errors' | 'save' | 'pull' | 'remove'>
}) {
  const { theme } = useNativeTheme()
  if (billing.rows.length === 0) return null
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: theme.text.primary }}>
        {PROVIDER_BILLING_TEXT.title}
      </Text>
      <Text style={{ fontSize: 12, color: theme.text.secondary, lineHeight: 17 }}>
        {PROVIDER_BILLING_TEXT.intro}
      </Text>
      {billing.rows.map((row) => (
        <ProviderRow
          key={row.key}
          row={row}
          pulling={!!billing.pulling[row.provider]}
          error={billing.errors[row.provider]}
          onSave={(key) => void billing.save(row.provider, key)}
          onPull={() => void billing.pull(row.provider, row.id)}
          onRemove={() => void billing.remove(row.provider, row.id)}
        />
      ))}
    </View>
  )
}
