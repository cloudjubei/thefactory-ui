import { useState, type ReactNode } from 'react'
import {
  MCP_SERVER_CLIENT_TEXT as TEXT,
  mcpServerClientDraftOf,
  mcpServerClientDraftProblem,
  mcpServerClientInputOf,
  type McpServerClientDraft,
  type McpServerClientInput,
  type McpServerView,
} from '../../../headless'
import { IconChevronDown } from '../../icons/IconChevronDown'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import { ConfirmDialog } from '../../primitives/Modal'
import { SecretInput } from '../SecretInput'

/** The three fields of a client the person registered: its id, its secret, its return address. */
export function McpServerClientFields({
  draft,
  secretSet = false,
  problem,
  onChange,
}: {
  draft: McpServerClientDraft
  /** A secret is stored: blank keeps it. */
  secretSet?: boolean
  problem?: string
  onChange: (next: McpServerClientDraft) => void
}) {
  const idProblem = problem === TEXT.idProblem ? problem : undefined
  const redirectProblem = problem === TEXT.redirectProblem ? problem : undefined
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[12px] text-(--text-secondary)">{TEXT.hint}</span>
      <Field label={TEXT.clientId} error={idProblem}>
        <Input
          value={draft.clientId}
          onChange={(e) => onChange({ ...draft, clientId: e.target.value })}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <Field label={TEXT.clientSecret} hint={secretSet ? TEXT.secretKeptHint : TEXT.secretHint}>
        <SecretInput
          value={draft.clientSecret}
          onChange={(e) => onChange({ ...draft, clientSecret: e.target.value })}
        />
      </Field>
      <Field label={TEXT.redirectUrl} hint={TEXT.redirectHint} error={redirectProblem}>
        <Input
          value={draft.redirectUrl}
          onChange={(e) => onChange({ ...draft, redirectUrl: e.target.value })}
          placeholder={TEXT.redirectPlaceholder}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
    </div>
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
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex items-center gap-1 self-start text-[12.5px] text-(--accent-primary) hover:underline"
      >
        {TEXT.use}
        <IconChevronDown className={`h-3.5 w-3.5 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? children : null}
    </div>
  )
}

export type McpServerClientActions = {
  /** Set the client the person registered; resolves whether it was kept. */
  onSetClient: (serverId: string, input: McpServerClientInput) => Promise<boolean>
  /** Forget it, after the person confirmed; resolves whether it went. */
  onClearClient: (serverId: string) => Promise<boolean>
}

/**
 * A server's own client: "Client: <id> · secret set" with Change and Forget
 * once set (never the secret), else the folded form to set one. Only where
 * the server signs in and is kept here.
 */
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
  /** Start on the form — for a fixed showcase state. */
  initialEditing?: boolean
  /** Start on Forget's confirm — for a fixed showcase state. */
  initialForgetting?: boolean
} & McpServerClientActions) {
  const [draft, setDraft] = useState<McpServerClientDraft | undefined>(
    initialEditing ? mcpServerClientDraftOf(view.client) : undefined,
  )
  const [forgetting, setForgetting] = useState(initialForgetting)
  if (!view.canSetClient) {
    return view.clientLine ? (
      <span className="text-[12px] text-(--text-secondary)">{view.clientLine}</span>
    ) : null
  }
  const problem = draft ? mcpServerClientDraftProblem(draft) : undefined
  const save = async () => {
    if (!draft || problem) return
    const input = mcpServerClientInputOf(draft)
    setDraft(undefined)
    await onSetClient(view.id, input)
  }
  const form = draft ? (
    <div className="flex flex-col gap-2">
      <McpServerClientFields
        draft={draft}
        secretSet={
          view.client?.hasClientSecret === true && draft.clientId.trim() === view.client.clientId
        }
        {...(draft.clientId.trim() ? { problem } : {})}
        onChange={setDraft}
      />
      <span className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => void save()}
          disabled={busy || problem !== undefined}
        >
          {TEXT.save}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDraft(undefined)}>
          {TEXT.cancel}
        </Button>
      </span>
    </div>
  ) : null
  return (
    <div className={`flex flex-col gap-2 ${view.savingClient ? 'opacity-70' : ''}`}>
      {view.clientLine && !draft ? (
        <span className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 text-[12.5px] break-all">{view.clientLine}</span>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || view.savingClient}
            onClick={() => setDraft(mcpServerClientDraftOf(view.client))}
          >
            {TEXT.change}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || view.savingClient}
            onClick={() => setForgetting(true)}
          >
            {TEXT.forget}
          </Button>
        </span>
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
    </div>
  )
}
