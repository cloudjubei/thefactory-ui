import { useState } from 'react'
import { Text, View } from 'react-native'
import { extractErrorMessage } from '../../../headless/api'
import type { CliTool } from '../../../headless/api'
import { useCliConfigs } from '../../../headless'
import { useCliSignIn } from '../../../headless/hooks/useCliSignIn'
import { CLI_SIGN_IN_TEXT } from '../../../headless/utils/cliSignInConstants'
import { cliSignInInstallView } from '../../../headless/utils/cliSignInInstall'
import Alert, { useAlertTextStyle } from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import LinkedText from '../LinkedText'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../primitives/Select'
import { nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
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
 * Native peer of web's `CliAddCredentialForm`. Settings → CLI agents "add
 * credential" flow shown in a modal: pick a CLI + label and sign it in inside
 * the app — the provider's page shows on the app's sign-in screen — and close
 * once the new login is saved. The list lives in {@link CliConfigForm}; both
 * share `useCliConfigs()`.
 */
export function CliAddCredentialForm({
  onClose,
  initialCli = 'claude-code',
}: CliAddCredentialFormProps) {
  const { theme } = useNativeTheme()
  const signIn = useCliSignIn(onClose)
  const alertWords = useAlertTextStyle('error')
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
    <View style={{ gap: nativeSpace[4] }}>
      {signIn.error ? (
        <Alert variant="error">
          <LinkedText text={signIn.error} style={alertWords} />
        </Alert>
      ) : null}
      {installError ? (
        <Alert variant="error">
          <LinkedText text={installError} style={alertWords} />
        </Alert>
      ) : null}
      {install?.kind === 'failed' ? (
        <Alert variant="error">
          <LinkedText text={install.message} style={alertWords} />
        </Alert>
      ) : null}
      <Field label="CLI">
        <Select
          value={addCli}
          onValueChange={(v) => {
            setAddCli(v as CliTool)
            setInstallError(null)
          }}
        >
          <SelectTrigger disabled={signingIn || install?.kind === 'building'}>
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
          onChangeText={setAddLabel}
          placeholder={cliLabel(addCli)}
          autoCapitalize="none"
          autoCorrect={false}
          disabled={signingIn}
        />
      </Field>

      {cliImagesLoading ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          Checking whether this CLI is installed…
        </Text>
      ) : null}
      {install?.kind === 'missing' || install?.kind === 'unknown' ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>{install.message}</Text>
      ) : null}
      {install?.kind === 'building' ? (
        <CliImageBuildProgress
          cliName={cliLabel(addCli)}
          update={install.update}
          output={cliImageBuildOutput[install.update.updateId]}
        />
      ) : null}

      {signingIn && !signIn.starting ? (
        <Text style={{ fontSize: 12, color: theme.text.secondary }}>
          {CLI_SIGN_IN_TEXT.signingIn}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpace[3] }}>
        <Button variant="secondary" onPress={() => void handleCancel()}>
          Cancel
        </Button>
        {canSignIn ? (
          <Button loading={signIn.starting} onPress={startAuthorize}>
            Authorize
          </Button>
        ) : null}
        {showInstall ? (
          <Button loading={installStarting} onPress={startInstall}>
            Install
          </Button>
        ) : null}
      </View>
    </View>
  )
}

export default CliAddCredentialForm
