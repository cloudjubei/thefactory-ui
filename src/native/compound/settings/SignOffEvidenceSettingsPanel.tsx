import { Text, View } from 'react-native'
import type { SignOffEvidenceMode, SignOffEvidenceSettings } from 'thefactory-tools/types'
import {
  SIGN_OFF_EVIDENCE_SETTINGS_COPY,
  type SignOffEvidenceSettingsView,
} from '../../../headless'
import { nativeFontFamilies, nativeSpace } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import Field from '../../primitives/Field'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'

export interface SignOffEvidenceSettingsPanelProps {
  /** What Settings shows; nothing until the owner is read. */
  view: SignOffEvidenceSettingsView | undefined
  /** Why the last save failed. */
  error: string | null
  onChange: (change: SignOffEvidenceSettings) => void
  onTypeFolder: (folder: string) => void
  onSaveFolder: () => void
}

/**
 * Native peer of web's `SignOffEvidenceSettingsPanel`: Off or Required, and
 * while Required the folder the files go to, whether the plan must list them
 * and whether a missing one blocks Approve.
 */
export default function SignOffEvidenceSettingsPanel({
  view,
  error,
  onChange,
  onTypeFolder,
  onSaveFolder,
}: SignOffEvidenceSettingsPanelProps) {
  const { theme } = useNativeTheme()
  const copy = SIGN_OFF_EVIDENCE_SETTINGS_COPY
  return (
    <View style={{ gap: nativeSpace[4] }}>
      <View style={{ gap: nativeSpace[1] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: nativeSpace[2] }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: theme.text.primary }}>
            {copy.heading}
          </Text>
          {view?.source ? (
            <Text style={{ fontSize: 12, color: theme.text.secondary }}>{view.source}</Text>
          ) : null}
        </View>
        {view ? (
          <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.intro}</Text>
        ) : null}
      </View>
      {!view ? (
        <Text style={{ fontSize: 13, color: theme.text.secondary }}>{copy.loading}</Text>
      ) : (
        <View style={{ gap: nativeSpace[4] }}>
          {error ? <Alert>{error}</Alert> : null}
          <SegmentedControl
            ariaLabel={copy.heading}
            size="sm"
            value={view.mode}
            options={view.modeOptions}
            onChange={(mode) => onChange({ mode: mode as SignOffEvidenceMode })}
          />
          {view.mode === 'required' ? (
            <View style={{ gap: nativeSpace[3] }}>
              <Field label={copy.folderField} hint={copy.folderHint} error={view.folderProblem}>
                <Input
                  value={view.folder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel={copy.folderField}
                  style={{ fontFamily: nativeFontFamilies.mono }}
                  onChangeText={onTypeFolder}
                  onSubmitEditing={onSaveFolder}
                  onBlur={onSaveFolder}
                />
              </Field>
              {view.folderDirty && !view.folderProblem ? (
                <View style={{ alignItems: 'flex-start' }}>
                  <Button size="sm" onPress={onSaveFolder}>
                    {copy.saveFolder}
                  </Button>
                </View>
              ) : null}
              <Switch
                label={copy.planMustList}
                checked={view.planMustList}
                onCheckedChange={(planMustList) => onChange({ planMustList })}
              />
              <Switch
                label={copy.missingBlocksApprove}
                checked={view.missingBlocksApprove}
                onCheckedChange={(missingBlocksApprove) => onChange({ missingBlocksApprove })}
              />
            </View>
          ) : (
            <Text style={{ fontSize: 13, color: theme.text.secondary }}>{view.offLine}</Text>
          )}
        </View>
      )}
    </View>
  )
}
