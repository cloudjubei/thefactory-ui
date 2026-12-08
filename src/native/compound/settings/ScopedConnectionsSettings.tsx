import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import {
  CONNECTION_SCOPE_COPY,
  connectionScopeLabel,
  connectionScopeOf,
  providerConnectionLine,
  scopeForUsedIn,
  useConnectionsUsedIn,
  useProviderConnections,
  withSignInScope,
  withoutProviderSignIns,
  type ConnectionUsedIn,
} from '../../../headless'
import { nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconPlus } from '../../icons'
import { Button } from '../../primitives/Button'
import { Modal } from '../../primitives/Modal'
import ConnectionScopeChip from './ConnectionScopeChip'
import ProviderConnectionsForm from './ProviderConnectionsForm'

export type ScopedConnectionsSettingsProps = {
  /** The group or project whose settings these are. */
  usedIn: ConnectionUsedIn
}

/** Native peer of web's `ScopedConnectionsSettings`: the connections a group or project may use, and Add, used by it from the start. */
export default function ScopedConnectionsSettings({ usedIn }: ScopedConnectionsSettingsProps) {
  const { theme } = useNativeTheme()
  const { createConnection, oauth, isLoaded } = useProviderConnections()
  const { connections, names, title } = useConnectionsUsedIn(usedIn)
  const [adding, setAdding] = useState(false)
  const scope = scopeForUsedIn(usedIn)
  const scopeKey = JSON.stringify(scope)
  const scopedOAuth = useMemo(
    () => withSignInScope(oauth, JSON.parse(scopeKey) as typeof scope),
    [oauth, scopeKey],
  )
  const shown = withoutProviderSignIns(connections)

  return (
    <View style={{ gap: nativeSpace[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpace[2] }}>
        <View style={{ flex: 1, gap: nativeSpace[1] }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
            {CONNECTION_SCOPE_COPY.sectionTitle}
          </Text>
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>
            {CONNECTION_SCOPE_COPY.sectionHint(title)}
          </Text>
        </View>
        <Button
          variant="secondary"
          size="icon"
          onPress={() => setAdding(true)}
          accessibilityLabel={CONNECTION_SCOPE_COPY.add}
        >
          <IconPlus size={18} color={theme.text.primary} />
        </Button>
      </View>
      <View
        style={{
          borderWidth: 1,
          borderColor: theme.border.subtle,
          borderRadius: nativeRadii[2],
          overflow: 'hidden',
        }}
      >
        {!isLoaded ? (
          <Text style={{ padding: nativeSpace[3], fontSize: 13, color: theme.text.secondary }}>
            Loading…
          </Text>
        ) : shown.length === 0 ? (
          <Text style={{ padding: nativeSpace[3], fontSize: 13, color: theme.text.secondary }}>
            {CONNECTION_SCOPE_COPY.none(title)}
          </Text>
        ) : (
          shown.map((c, i) => (
            <View
              key={c.id}
              style={{
                gap: nativeSpace[1],
                paddingHorizontal: nativeSpace[3],
                paddingVertical: nativeSpace[2],
                ...(i > 0 ? { borderTopWidth: 1, borderTopColor: theme.border.subtle } : {}),
              }}
            >
              <Text
                style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}
                numberOfLines={1}
              >
                {c.name}
              </Text>
              <Text style={{ fontSize: 12, color: theme.text.secondary }} numberOfLines={1}>
                {providerConnectionLine(c)}
              </Text>
              <ConnectionScopeChip label={connectionScopeLabel(connectionScopeOf(c), names)} />
            </View>
          ))
        )}
      </View>
      <Modal
        isOpen={adding}
        onClose={() => setAdding(false)}
        title={CONNECTION_SCOPE_COPY.addTitle(title)}
        size="lg"
      >
        {adding ? (
          <ProviderConnectionsForm
            mode={{
              kind: 'create',
              onSubmit: (input) => createConnection({ ...input, scope }),
            }}
            oauth={scopedOAuth}
            onCancel={() => setAdding(false)}
          />
        ) : null}
      </Modal>
    </View>
  )
}
