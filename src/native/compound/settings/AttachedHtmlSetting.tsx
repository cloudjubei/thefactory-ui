import { Text, View } from 'react-native'
import type { UseAttachedHtmlSettings } from '../../../headless/hooks/useAttachedHtmlSettings'
import { ATTACHED_HTML_SETTINGS_TEXT } from '../../../headless/utils/attachedHtmlSettingsConstants'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Switch } from '../../primitives/Switch'

export interface AttachedHtmlSettingProps {
  /** `useAttachedHtmlSettings()`: the setting for the account signed in. */
  setting: UseAttachedHtmlSettings
}

/**
 * The one setting "Run scripts in attached HTML files": a switch that changes at once (and goes
 * back if it cannot be kept, saying why). Until the first answer it waits; when it could not be
 * read it says so instead of showing a default, since files are shown with scripts off meanwhile.
 * Takes the host's `useAttachedHtmlSettings()`, so a showcase can draw each state on fixed data.
 * Native peer of web's `AttachedHtmlSettings`, with the same words.
 */
export default function AttachedHtmlSetting({ setting }: AttachedHtmlSettingProps) {
  const { theme } = useNativeTheme()
  const { runScripts, readError, saveError, label, setRunScripts } = setting
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Switch
          accessibilityLabel={label}
          checked={runScripts === true}
          disabled={runScripts === null}
          onCheckedChange={(next) => void setRunScripts(next)}
        />
        <Text style={{ flex: 1, fontSize: 14, color: theme.text.primary }}>{label}</Text>
      </View>
      {readError ? (
        <Alert variant="error">{ATTACHED_HTML_SETTINGS_TEXT.readFailed(readError.message)}</Alert>
      ) : null}
      {saveError ? (
        <Alert variant="error">{ATTACHED_HTML_SETTINGS_TEXT.saveFailed(saveError.message)}</Alert>
      ) : null}
    </View>
  )
}
