import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  MCP_SERVER_CLIENT_TEXT as TEXT,
  mcpServerClientDraftOf,
  mcpServerClientDraftProblem,
  mcpServerClientInputOf,
  type McpServerClientDraft,
  type McpServerClientInput,
  type McpServerView,
} from '../../../headless'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconChevronDown } from '../../icons'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { ConfirmDialog } from '../../primitives/Modal'
import { SecretInput } from '../../primitives/SecretInput'

/** Native peer of web's `McpServerClientFields`: the client's id, secret and return address. */
export function McpServerClientFields({
  draft,
  secretSet = false,
  problem,
  onChange,
}: {
  draft: McpServerClientDraft
  secretSet?: boolean
  problem?: string
  onChange: (next: McpServerClientDraft) => void
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[3] }}>
      <Text style={{ fontSize: 12, color: theme.text.secondary }}>{TEXT.hint}</Text>
      <Field label={TEXT.clientId} {...(problem === TEXT.idProblem ? { error: problem } : {})}>
        <Input
          value={draft.clientId}
          onChangeText={(clientId) => onChange({ ...draft, clientId })}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
      <Field label={TEXT.clientSecret} hint={secretSet ? TEXT.secretKeptHint : TEXT.secretHint}>
        <SecretInput
          value={draft.clientSecret}
          onChangeText={(clientSecret) => onChange({ ...draft, clientSecret })}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
      <Field
        label={TEXT.redirectUrl}
        hint={TEXT.redirectHint}
        {...(problem === TEXT.redirectProblem ? { error: problem } : {})}
      >
        <Input
          value={draft.redirectUrl}
          onChangeText={(redirectUrl) => onChange({ ...draft, redirectUrl })}
          placeholder={TEXT.redirectPlaceholder}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
    </View>
  )
}

/** "Use a client you registered", folded until pressed. */
export function McpServerClientFold({
  open,
  onToggle,
  children,
}: {
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  const { theme } = useNativeTheme()
  return (
    <View style={{ gap: nativeSpace[2] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 }}
      >
        <Text style={{ fontSize: 13, color: theme.accent.primary }}>{TEXT.use}</Text>
        <View style={open ? { transform: [{ rotate: '180deg' }] } : undefined}>
          <IconChevronDown size={14} color={theme.accent.primary} />
        </View>
      </Pressable>
      {open ? children : null}
    </View>
  )
}

export type McpServerClientActions = {
  onSetClient: (serverId: string, input: McpServerClientInput) => Promise<boolean>
  onClearClient: (serverId: string) => Promise<boolean>
}

/** Native peer of web's `McpServerClientSection`. */
export function McpServerClientSection({
  view,
  busy,
  onSetClient,
  onClearClient,
  initialEditing = false,
  initialForgetting = false,
}: {
  view: McpServerView
  busy: boolean
  initialEditing?: boolean
  initialForgetting?: boolean
} & McpServerClientActions) {
  const { theme } = useNativeTheme()
  const [draft, setDraft] = useState<McpServerClientDraft | undefined>(
    initialEditing ? mcpServerClientDraftOf(view.client) : undefined,
  )
  const [forgetting, setForgetting] = useState(initialForgetting)
  const small = { fontSize: 12, color: theme.text.secondary }
  if (!view.canSetClient) {
    return view.clientLine ? <Text style={small}>{view.clientLine}</Text> : null
  }
  const problem = draft ? mcpServerClientDraftProblem(draft) : undefined
  const save = async () => {
    if (!draft || problem) return
    const input = mcpServerClientInputOf(draft)
    setDraft(undefined)
    await onSetClient(view.id, input)
  }
  const form = draft ? (
    <View style={{ gap: nativeSpace[2] }}>
      <McpServerClientFields
        draft={draft}
        secretSet={
          view.client?.hasClientSecret === true && draft.clientId.trim() === view.client.clientId
        }
        {...(draft.clientId.trim() && problem ? { problem } : {})}
        onChange={setDraft}
      />
      <View style={{ flexDirection: 'row', gap: nativeSpace[2] }}>
        <Button
          size="sm"
          variant="secondary"
          onPress={() => void save()}
          disabled={busy || problem !== undefined}
        >
          {TEXT.save}
        </Button>
        <Button size="sm" variant="ghost" onPress={() => setDraft(undefined)}>
          {TEXT.cancel}
        </Button>
      </View>
    </View>
  ) : null
  return (
    <View style={{ gap: nativeSpace[2], opacity: view.savingClient ? 0.7 : 1 }}>
      {view.clientLine && !draft ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 13, color: theme.text.primary, flexShrink: 1 }}>
            {view.clientLine}
          </Text>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || view.savingClient}
            onPress={() => setDraft(mcpServerClientDraftOf(view.client))}
          >
            {TEXT.change}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || view.savingClient}
            onPress={() => setForgetting(true)}
          >
            {TEXT.forget}
          </Button>
        </View>
      ) : null}
      {view.clientLine ? (
        form
      ) : (
        <McpServerClientFold
          open={draft !== undefined}
          onToggle={() => setDraft(draft ? undefined : mcpServerClientDraftOf(undefined))}
        >
          {form}
        </McpServerClientFold>
      )}
      <ConfirmDialog
        isOpen={forgetting}
        onClose={() => setForgetting(false)}
        title={TEXT.forgetTitle}
        description={TEXT.forgetBody}
        confirmLabel={TEXT.forget}
        destructive
        onConfirm={() => {
          setForgetting(false)
          void onClearClient(view.id)
        }}
      />
    </View>
  )
}
