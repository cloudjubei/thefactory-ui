import { useEffect, useMemo, useState } from 'react'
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
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import { CopyButton } from '../CopyButton'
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

const MUTED = 'm-0 text-[12.5px] text-(--text-secondary)'

/**
 * One form for every kind of connection: tickets, Slack, an MCP server, a
 * recording site or npm, chosen at the top. In a group's or project's settings the new
 * connection is used there; in Settings → Connections a ticket connection is
 * used everywhere and the other kinds start used nowhere.
 */
export default function NewConnectionForm({
  initialKind = NEW_CONNECTION_DEFAULT_KIND,
  ...props
}: NewConnectionFormProps) {
  const [kind, setKind] = useState<NewConnectionKind>(initialKind)
  const scope = newConnectionScope(kind, props.usedIn)
  const part = { ...props, scope }
  return (
    <div className="flex flex-col gap-4">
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
    </div>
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
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onCancel}>
        {COPY.cancel}
      </Button>
      <Button disabled={submit.disabled} loading={submit.loading} onClick={submit.onPress}>
        {submit.label}
      </Button>
    </div>
  )
}

function SlackPart({ oauth, scope, usedIn, slackRedirectUrl, onCancel }: PartProps) {
  const [clientId, setClientId] = useState('')
  const signIn = useProviderOAuthFlow(oauth)
  const problem = slackClientIdProblem(clientId)
  const offered = slackSignInOffered(oauth.setup)

  useEffect(() => {
    if (signIn.step === 'done') onCancel()
  }, [signIn.step, onCancel])

  return (
    <div className="flex flex-col gap-3">
      <p className={MUTED}>{SLACK_TEXT.why}</p>
      {signIn.error ? <Alert>{signIn.error}</Alert> : null}
      <Field
        label={SLACK_TEXT.clientId}
        hint={SLACK_TEXT.clientIdHint}
        error={clientId.trim() ? problem : undefined}
      >
        <Input
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder={SLACK_TEXT.clientIdPlaceholder}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-medium">{SLACK_TEXT.redirectUrl}</span>
        <div className="flex min-w-0 items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-md border border-(--border-subtle) bg-(--surface-muted) px-2 py-1.5 font-mono text-[12px]">
            {slackRedirectUrl}
          </code>
          <CopyButton text={slackRedirectUrl} label={SLACK_TEXT.copy} title={SLACK_TEXT.copy} />
        </div>
        <span className="text-xs opacity-60">{SLACK_TEXT.redirectUrlHint}</span>
      </div>
      {!usedIn ? <p className={MUTED}>{COPY.slackStartsNowhere}</p> : null}
      {!offered ? <p className={MUTED}>{COPY.slackNotSetUp}</p> : null}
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
    </div>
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
  const [draft, setDraft] = useState<McpServerDraft>(initialMcpDraft)
  const { saving, error, add } = useAdd(onCreate, onCreated, onCancel)
  const problem = mcpServerConnectionDraftProblem(draft, connections)
  return (
    <div className="flex flex-col gap-3">
      {error ? <Alert>{error}</Alert> : null}
      <Field label={MCP_SERVER_FIELD_LABELS.name} hint={MCP_SERVER_NAME_HINT}>
        <Input
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder={MCP_SERVER_NAME_PLACEHOLDER}
        />
      </Field>
      <Field label={MCP_SERVER_FIELD_LABELS.url} error={draft.url.trim() ? problem : undefined}>
        <Input
          value={draft.url}
          onChange={(e) => setDraft({ ...draft, url: e.target.value })}
          placeholder={MCP_SERVER_URL_PLACEHOLDER}
          spellCheck={false}
        />
      </Field>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">{MCP_SERVER_FIELD_LABELS.authType}</span>
        <SegmentedControl
          ariaLabel={MCP_SERVER_FIELD_LABELS.authType}
          value={draft.authType}
          onChange={(authType) => setDraft({ ...draft, authType: authType as McpServerAuthType })}
          options={MCP_SERVER_AUTH_ORDER.map((authType) => ({
            value: authType,
            label: MCP_SERVER_AUTH_LABELS[authType],
          }))}
        />
        <span className="text-xs opacity-60">{MCP_SERVER_AUTH_HINTS[draft.authType]}</span>
      </div>
      <Actions
        onCancel={onCancel}
        submit={{
          label: COPY.add,
          disabled: problem !== undefined,
          loading: saving,
          onPress: () => void add(mcpServerConnectionBody(draft, scope), 'mcp-server'),
        }}
      />
    </div>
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
  const choices = recordingSiteChoices(sites ?? [], connections)
  const open = choices.filter((c) => !c.taken)
  const [siteId, setSiteId] = useState<string | undefined>(undefined)
  const chosen = open.find((c) => c.id === siteId) ?? open[0]
  const { saving, error, add } = useAdd(onCreate, onCreated, onCancel)
  return (
    <div className="flex flex-col gap-3">
      {error ? <Alert>{error}</Alert> : null}
      <p className={MUTED}>{COPY.recordingSiteHint}</p>
      {sites === undefined ? (
        <p className={MUTED}>{COPY.recordingSitesLoading}</p>
      ) : open.length === 0 ? (
        <p className={MUTED}>{COPY.recordingSitesNone}</p>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium">{COPY.recordingSitePick}</span>
          <SegmentedControl
            ariaLabel={COPY.recordingSitePick}
            value={chosen?.id ?? ''}
            onChange={setSiteId}
            options={open.map((c) => ({ value: c.id, label: c.name }))}
          />
        </div>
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
    </div>
  )
}
