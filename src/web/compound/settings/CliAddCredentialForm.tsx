import { useState } from 'react'
import { extractErrorMessage } from '../../../headless/api'
import type { CliTool } from '../../../headless/api'
import { useCliConfigs } from '../../../headless'
import { useCliSignIn } from '../../../headless/hooks/useCliSignIn'
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import { cliSignInInstallView } from '../../../headless/utils/cliSignInInstall'
import {
  Alert,
  Button,
  Field,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../..'
import LinkedText from '../LinkedText'
import { CliImageBuildProgress } from './CliImageBuildProgress'

const CLI_OPTIONS: ReadonlyArray<{ value: CliTool; label: string }> = [
  { value: 'claude-code', label: 'Claude Code' },
  { value: 'cursor-agent', label: 'Cursor Agent' },
  { value: 'codex', label: 'Codex' },
  { value: 'antigravity', label: 'Antigravity' },
]

const CLI_LABELS: Record<string, string> = {
  'claude-code': 'Claude Code',
  'cursor-agent': 'Cursor Agent',
  codex: 'Codex',
  antigravity: 'Antigravity',
}

function cliLabel(cli: string): string {
  return CLI_LABELS[cli] ?? cli
}

export interface CliAddCredentialFormProps {
  /** Close the host modal. Called on a successful authorization and on Cancel. */
  onClose: () => void
  /** CLI selected when the form opens. Defaults to Claude Code. */
  initialCli?: CliTool
}

/**
 * Settings → CLI agents "add credential" flow, shown in a modal (mirrors
 * `LLMConfigForm`). Picks a CLI + label and signs it in inside the app: the
 * provider's page shows in the app's sign-in view, and the modal closes once
 * the new login is saved. The credential list lives in {@link CliConfigForm};
 * both share `useCliConfigs()` state.
 */
export function CliAddCredentialForm({
  onClose,
  initialCli = 'claude-code',
}: CliAddCredentialFormProps) {
  const signIn = useCliSignIn(onClose)
  const {
    cliImageVersions,
    cliImageDocker,
    cliImagesLoading,
    cliImageBuildOutput,
    startCliImageBuild,
  } = useCliConfigs()
  const [addCli, setAddCli] = useState<CliTool>(initialCli)
  const [addLabel, setAddLabel] = useState('')
  const [installStarting, setInstallStarting] = useState(false)
  const [installError, setInstallError] = useState<string | null>(null)
  const signingIn = signIn.pending !== undefined
  const image = cliImageVersions.find((row) => row.cli === addCli)
  const install = cliImagesLoading
    ? undefined
    : cliSignInInstallView({ cliName: cliLabel(addCli), row: image, docker: cliImageDocker })
  const canSignIn = install?.kind === 'ready'
  const showInstall =
    install?.kind === 'missing' || install?.kind === 'failed' || install?.kind === 'unknown'

  const startAuthorize = () =>
    signIn.start({ cli: addCli, label: addLabel.trim() || cliLabel(addCli) })

  const startInstall = () => {
    setInstallError(null)
    setInstallStarting(true)
    startCliImageBuild(addCli)
      .catch((err: unknown) => {
        setInstallError(extractErrorMessage(err, 'The image build could not be started.'))
      })
      .finally(() => setInstallStarting(false))
  }

  const handleCancel = async () => {
    await signIn.stop()
    onClose()
  }

  return (
    <div className="flex flex-col gap-3">
      {signIn.error && (
        <Alert>
          <LinkedText text={signIn.error} />
        </Alert>
      )}
      {installError && (
        <Alert>
          <LinkedText text={installError} />
        </Alert>
      )}
      {install?.kind === 'failed' && (
        <Alert>
          <LinkedText text={install.message} />
        </Alert>
      )}
      <Field label="CLI">
        <Select
          value={addCli}
          onValueChange={(v) => {
            setAddCli(v as CliTool)
            setInstallError(null)
          }}
          disabled={signingIn || install?.kind === 'building'}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select CLI" />
          </SelectTrigger>
          <SelectContent>
            {CLI_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Label" hint="A name you'll recognise, e.g. “Claude Code (work)”">
        <Input
          value={addLabel}
          onChange={(e) => setAddLabel(e.target.value)}
          placeholder={cliLabel(addCli)}
          disabled={signingIn}
        />
      </Field>

      {cliImagesLoading && (
        <span className="text-xs text-(--text-secondary)">
          Checking whether this CLI is installed…
        </span>
      )}
      {(install?.kind === 'missing' || install?.kind === 'unknown') && (
        <span className="text-xs text-(--text-secondary)">{install.message}</span>
      )}
      {install?.kind === 'building' && (
        <CliImageBuildProgress
          cliName={cliLabel(addCli)}
          update={install.update}
          output={cliImageBuildOutput[install.update.updateId]}
        />
      )}

      {signingIn && !signIn.starting && (
        <span className="text-xs text-(--text-secondary)">{CLI_SIGN_IN_TEXT.signingIn}</span>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={() => void handleCancel()}>
          Cancel
        </Button>
        {canSignIn && (
          <Button type="button" loading={signIn.starting} onClick={startAuthorize}>
            Authorize
          </Button>
        )}
        {showInstall && (
          <Button type="button" loading={installStarting} onClick={startInstall}>
            Install
          </Button>
        )}
      </div>
    </div>
  )
}

export default CliAddCredentialForm
