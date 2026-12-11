import { useAttachedHtmlSettings } from '../../../headless/hooks/useAttachedHtmlSettings'
import { ATTACHED_HTML_SETTINGS_TEXT } from '../../../headless/utils/attachedHtmlSettingsConstants'
import Alert from '../../primitives/Alert'
import { Switch } from '../../primitives/Switch'

/**
 * "Run scripts in attached HTML files", on by default: whether an HTML file attached in a chat runs
 * its own scripts inside its sandbox, for the person and the agent alike. It changes at once; until
 * the first answer it cannot be changed, and a failed read says so instead of showing the default.
 */
export default function AttachedHtmlSettings() {
  const { runScripts, readError, label, saveError, setRunScripts } = useAttachedHtmlSettings()
  return (
    <div className="flex flex-col gap-2">
      <Switch
        checked={runScripts === true}
        disabled={runScripts === null}
        onCheckedChange={(checked) => void setRunScripts(checked)}
        label={label}
      />
      {readError ? (
        <Alert>{ATTACHED_HTML_SETTINGS_TEXT.readFailed(readError.message)}</Alert>
      ) : null}
      {saveError ? (
        <Alert>{ATTACHED_HTML_SETTINGS_TEXT.saveFailed(saveError.message)}</Alert>
      ) : null}
    </div>
  )
}
