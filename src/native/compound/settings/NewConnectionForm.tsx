import { useEffect, useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import {
  CONNECTION_KIND_COPY as COPY,
  MCP_SERVER_AUTH_HINTS,
  MCP_SERVER_AUTH_LABELS,
  MCP_SERVER_AUTH_ORDER,
  MCP_SERVER_EMPTY_DRAFT,
  MCP_SERVER_FIELD_LABELS,
  MCP_SERVER_NAME_HINT,
  MCP_SERVER_NAME_PLACEHOLDER,
  MCP_SERVER_URL_PLACEHOLDER,
  NEW_CONNECTION_DEFAULT_KIND,
  NEW_CONNECTION_KIND_OPTIONS,
  SLACK_PROVIDER,
  SLACK_SETTINGS_TEXT as SLACK_TEXT,
  extractErrorMessage,
  mcpServerConnectionBody,
  mcpServerConnectionDraftProblem,
  newConnectionScope,
  npmConnectionBody,
  recordingSiteChoices,
  recordingSiteConnectionBody,
  slackClientIdProblem,
  slackConnectionSignInBody,
  slackSignInOffered,
  useProviderOAuthFlow,
  withSignInScope,
  type ConnectionUsedIn,
  type McpServerAuthType,
  type McpServerDraft,
  type NewConnectionBody,
  type NewConnectionKind,
  type ProviderOAuthActions,
  type ProviderOAuthState,
} from '../../../headless'
import type { GetProviderConnectionResponse } from '../../../headless/api'
import { nativeFontFamilies, nativeRadii, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import { useClipboardHost } from '../ClipboardHostContext'
import NpmConnectionForm from './NpmConnectionForm'
import ProviderConnectionsForm from './ProviderConnectionsForm'

export type NewConnectionFormProps = {
  /** The group or project it is added in: it starts used there. Absent in Settings → Connections. */
  usedIn?: ConnectionUsedIn
  /** Every connection held, to tell what is taken. */
  connections: readonly GetProviderConnectionResponse[]
  oauth: ProviderOAuthActions
  /** npm's sign-in in the person's browser; absent offers an npm token alone. */
  npmSignIn?: ProviderOAuthActions
  /** The recording sites there are; undefined while they are read. */
  sites: readonly { id: string; name: string }[] | undefined
  /** Where Slack sends the person back to, to register with their Slack app. */
  slackRedirectUrl: string
  onCreate: (body: NewConnectionBody) => Promise<GetProviderConnectionResponse>
  /** A connection was added through Add (not a sign-in). */
  onCreated?: (connection: GetProviderConnectionResponse, kind: NewConnectionKind) => void
  onCancel: () => void
  /** Start on this kind, for a fixed showcase state. */
  initialKind?: NewConnectionKind
  /** Start with this server typed, for a fixed showcase state. */
  initialMcpDraft?: McpServerDraft
  /** Start npm's sign-in in this state, for a fixed showcase state. */
  initialNpmSignIn?: ProviderOAuthState
}

type PartProps = Omit<NewConnectionFormProps, 'initialKind'> & {
  scope: ReturnType<typeof newConnectionScope>
}

function useMuted() {
  const { theme } = useNativeTheme()
  return { fontSize: 13, color: theme.text.secondary } as const
}

/** Native peer of web's `NewConnectionForm`: one form for every kind of connection, chosen at the top. */
export default function NewConnectionForm({
  initialKind = NEW_CONNECTION_DEFAULT_KIND,
  ...props
}: NewConnectionFormProps) {
  const [kind, setKind] = useState<NewConnectionKind>(initialKind)
  const scope = newConnectionScope(kind, props.usedIn)
  const part = { ...props, scope }
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <SegmentedControl
        ariaLabel={COPY.kindLabel}
        value={kind}
        onChange={(next) => setKind(next as NewConnectionKind)}
        options={NEW_CONNECTION_KIND_OPTIONS.map((o) => ({ value: o.kind, label: o.label }))}
      />
      {kind === 'tickets' ? <TicketsPart {...part} /> : null}
      {kind === 'slack' ? <SlackPart {...part} /> : null}
      {kind === 'mcp-server' ? <McpServerPart {...part} /> : null}
      {kind === 'recording-site' ? <RecordingSitePart {...part} /> : null}
      {kind === 'npm' ? <NpmPart {...part} /> : null}
    </View>
  )
}

function TicketsPart({ oauth, scope, onCreate, onCreated, onCancel }: PartProps) {
  const scopeKey = JSON.stringify(scope ?? null)
  const scopedOAuth = useMemo(
    () => withSignInScope(oauth, JSON.parse(scopeKey) ?? undefined),
    [oauth, scopeKey],
  )
  return (
    <ProviderConnectionsForm
      mode={{
        kind: 'create',
        onSubmit: async (input) => {
          const added = await onCreate(scope ? { ...input, scope } : input)
          onCreated?.(added, 'tickets')
        },
      }}
      oauth={scopedOAuth}
      onCancel={onCancel}
    />
  )
}

function Actions({
  onCancel,
  submit,
}: {
  onCancel: () => void
  submit: { label: string; disabled: boolean; loading: boolean; onPress: () => void }
}) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[2] }}>
      <Button variant="outline" onPress={onCancel}>
        {COPY.cancel}
      </Button>
      <Button disabled={submit.disabled} loading={submit.loading} onPress={submit.onPress}>
        {submit.label}
      </Button>
    </View>
  )
}

function SlackPart({ oauth, scope, usedIn, slackRedirectUrl, onCancel }: PartProps) {
  const { theme } = useNativeTheme()
  const muted = useMuted()
  const { copyText } = useClipboardHost()
  const [copied, setCopied] = useState(false)
  const [clientId, setClientId] = useState('')
  const signIn = useProviderOAuthFlow(oauth)
  const problem = slackClientIdProblem(clientId)
  const offered = slackSignInOffered(oauth.setup)

  useEffect(() => {
    if (signIn.step === 'done') onCancel()
  }, [signIn.step, onCancel])

  return (
    <View style={{ gap: nativeSpace[3] }}>
      <Text style={muted}>{SLACK_TEXT.why}</Text>
      {signIn.error ? <Alert>{signIn.error}</Alert> : null}
      <Field
        label={SLACK_TEXT.clientId}
        hint={SLACK_TEXT.clientIdHint}
        error={clientId.trim() ? problem : undefined}
      >
        <Input
          value={clientId}
          onChangeText={setClientId}
          placeholder={SLACK_TEXT.clientIdPlaceholder}
          accessibilityLabel={SLACK_TEXT.clientId}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
        />
      </Field>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
          {SLACK_TEXT.redirectUrl}
        </Text>
        <Text
          selectable
          style={{
            fontFamily: nativeFontFamilies.mono,
            fontSize: 12,
            color: theme.text.primary,
            borderWidth: 1,
            borderColor: theme.border.subtle,
            borderRadius: nativeRadii[2],
            backgroundColor: theme.surface.muted,
            paddingHorizontal: nativeSpace[2],
            paddingVertical: 6,
          }}
        >
          {slackRedirectUrl}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1, fontSize: 12, color: theme.text.muted }}>
            {SLACK_TEXT.redirectUrlHint}
          </Text>
          {copyText ? (
            <Button
              size="sm"
              variant="secondary"
              onPress={() => {
                void copyText(slackRedirectUrl).then(() => setCopied(true))
              }}
            >
              {copied ? '✓' : SLACK_TEXT.copy}
            </Button>
          ) : null}
        </View>
      </View>
      {!usedIn ? <Text style={muted}>{COPY.slackStartsNowhere}</Text> : null}
      {!offered ? <Text style={muted}>{COPY.slackNotSetUp}</Text> : null}
      <Actions
        onCancel={onCancel}
        submit={{
          label: SLACK_TEXT.signIn,
          disabled: !offered || problem !== undefined,
          loading: signIn.step === 'starting',
          onPress: () =>
            void signIn.start(SLACK_PROVIDER, slackConnectionSignInBody(clientId, scope)),
        }}
      />
    </View>
  )
}

function useAdd(
  onCreate: PartProps['onCreate'],
  onCreated: PartProps['onCreated'],
  onCancel: () => void,
) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const add = async (body: NewConnectionBody, kind: NewConnectionKind) => {
    setSaving(true)
    setError(null)
    try {
      const added = await onCreate(body)
      if (onCreated) onCreated(added, kind)
      else onCancel()
    } catch (err) {
      setError(extractErrorMessage(err, COPY.addFailed))
    } finally {
      setSaving(false)
    }
  }
  return { saving, error, add }
}

function McpServerPart({
  connections,
  scope,
  onCreate,
  onCreated,
  onCancel,
  initialMcpDraft = MCP_SERVER_EMPTY_DRAFT,
}: PartProps) {
  const { theme } = useNativeTheme()
  const [draft, setDraft] = useState<McpServerDraft>(initialMcpDraft)
  const { saving, error, add } = useAdd(onCreate, onCreated, onCancel)
  const problem = mcpServerConnectionDraftProblem(draft, connections)
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {error ? <Alert>{error}</Alert> : null}
      <Field label={MCP_SERVER_FIELD_LABELS.name} hint={MCP_SERVER_NAME_HINT}>
        <Input
          value={draft.name}
          onChangeText={(name) => setDraft({ ...draft, name })}
          placeholder={MCP_SERVER_NAME_PLACEHOLDER}
          accessibilityLabel={MCP_SERVER_FIELD_LABELS.name}
        />
      </Field>
      <Field label={MCP_SERVER_FIELD_LABELS.url} error={draft.url.trim() ? problem : undefined}>
        <Input
          value={draft.url}
          onChangeText={(url) => setDraft({ ...draft, url })}
          placeholder={MCP_SERVER_URL_PLACEHOLDER}
          accessibilityLabel={MCP_SERVER_FIELD_LABELS.url}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Field>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
          {MCP_SERVER_FIELD_LABELS.authType}
        </Text>
        <SegmentedControl
          ariaLabel={MCP_SERVER_FIELD_LABELS.authType}
          value={draft.authType}
          onChange={(authType) => setDraft({ ...draft, authType: authType as McpServerAuthType })}
          options={MCP_SERVER_AUTH_ORDER.map((authType) => ({
            value: authType,
            label: MCP_SERVER_AUTH_LABELS[authType],
          }))}
        />
        <Text style={{ fontSize: 12, color: theme.text.muted }}>
          {MCP_SERVER_AUTH_HINTS[draft.authType]}
        </Text>
      </View>
      <Actions
        onCancel={onCancel}
        submit={{
          label: COPY.add,
          disabled: problem !== undefined,
          loading: saving,
          onPress: () => void add(mcpServerConnectionBody(draft, scope), 'mcp-server'),
        }}
      />
    </View>
  )
}

function NpmPart({ scope, npmSignIn, initialNpmSignIn, onCreate, onCreated, onCancel }: PartProps) {
  const scopeKey = JSON.stringify(scope ?? null)
  const scopedSignIn = useMemo(
    () => (npmSignIn ? withSignInScope(npmSignIn, JSON.parse(scopeKey) ?? undefined) : undefined),
    [npmSignIn, scopeKey],
  )
  return (
    <NpmConnectionForm
      {...(scopedSignIn ? { signIn: scopedSignIn } : {})}
      {...(initialNpmSignIn ? { initialSignIn: initialNpmSignIn } : {})}
      onSubmit={async (draft) => {
        const added = await onCreate(npmConnectionBody(draft, scope))
        if (onCreated) onCreated(added, 'npm')
        else onCancel()
      }}
      onCancel={onCancel}
    />
  )
}

function RecordingSitePart({
  connections,
  sites,
  scope,
  onCreate,
  onCreated,
  onCancel,
}: PartProps) {
  const { theme } = useNativeTheme()
  const muted = useMuted()
  const open = recordingSiteChoices(sites ?? [], connections).filter((c) => !c.taken)
  const [siteId, setSiteId] = useState<string | undefined>(undefined)
  const chosen = open.find((c) => c.id === siteId) ?? open[0]
  const { saving, error, add } = useAdd(onCreate, onCreated, onCancel)
  return (
    <View style={{ gap: nativeSpace[3] }}>
      {error ? <Alert>{error}</Alert> : null}
      <Text style={muted}>{COPY.recordingSiteHint}</Text>
      {sites === undefined ? (
        <Text style={muted}>{COPY.recordingSitesLoading}</Text>
      ) : open.length === 0 ? (
        <Text style={muted}>{COPY.recordingSitesNone}</Text>
      ) : (
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 14, fontWeight: '500', color: theme.text.primary }}>
            {COPY.recordingSitePick}
          </Text>
          <SegmentedControl
            ariaLabel={COPY.recordingSitePick}
            value={chosen?.id ?? ''}
            onChange={setSiteId}
            options={open.map((c) => ({ value: c.id, label: c.name }))}
          />
        </View>
      )}
      <Actions
        onCancel={onCancel}
        submit={{
          label: COPY.add,
          disabled: !chosen,
          loading: saving,
          onPress: () => {
            if (chosen) void add(recordingSiteConnectionBody(chosen, scope), 'recording-site')
          },
        }}
      />
    </View>
  )
}
