import { Text, View } from 'react-native'
import {
  DEPLOYMENT_DRY_RUN_LABEL,
  DEPLOYMENT_DRY_RUN_NOTE,
  DEPLOYMENT_EXACT_VERSION_LABEL,
  DEPLOYMENT_EXACT_VERSION_PLACEHOLDER,
  DEPLOYMENT_RELEASE_BUMPS,
  DEPLOYMENT_VERSION_FROM_PACKAGE,
  DEPLOYMENT_VERSION_LABEL,
  type DeploymentReleaseBump,
  type DeploymentReleasePick as Pick,
  type DeploymentReleaseStartView,
} from '../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { Input } from '../../primitives/Input'
import SegmentedControl from '../../primitives/SegmentedControl'
import { Switch } from '../../primitives/Switch'

export type DeploymentReleasePickProps = {
  release: DeploymentReleaseStartView
  onChange: (patch: Partial<Pick>) => void
}

/** Native peer of web's `DeploymentReleasePick`: the version and dry run on the publish step. */
export default function DeploymentReleasePick({ release, onChange }: DeploymentReleasePickProps) {
  const { theme, status } = useNativeTheme()
  return (
    <View
      style={{
        gap: 6,
        padding: 12,
        borderWidth: 1,
        borderRadius: nativeRadii[3],
        borderColor: theme.border.default,
        backgroundColor: theme.surface.base,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <SegmentedControl
          size="sm"
          ariaLabel={DEPLOYMENT_VERSION_LABEL}
          value={release.bump}
          onChange={(bump) => onChange({ bump: bump as DeploymentReleaseBump })}
          options={DEPLOYMENT_RELEASE_BUMPS.map((b) => ({ value: b.value, label: b.label }))}
        />
        {release.bump === 'exact' ? (
          <View style={{ width: 128 }}>
            <Input
              size="sm"
              value={release.exact}
              onChangeText={(exact) => onChange({ exact })}
              placeholder={DEPLOYMENT_EXACT_VERSION_PLACEHOLDER}
              accessibilityLabel={DEPLOYMENT_EXACT_VERSION_LABEL}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        ) : null}
        {release.to ? (
          <Text style={{ fontSize: 12, color: theme.text.secondary }}>
            {release.from ? `${release.from} → ` : ''}
            <Text style={{ fontFamily: nativeFontFamilies.mono, color: theme.text.primary }}>
              {release.to}
            </Text>
          </Text>
        ) : release.bump !== 'exact' ? (
          <Text style={{ fontSize: 12, color: theme.text.muted }}>
            {DEPLOYMENT_VERSION_FROM_PACKAGE}
          </Text>
        ) : null}
      </View>
      <Switch
        checked={release.dryRun}
        onCheckedChange={(dryRun) => onChange({ dryRun })}
        label={DEPLOYMENT_DRY_RUN_LABEL}
      />
      {release.dryRun ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{DEPLOYMENT_DRY_RUN_NOTE}</Text>
      ) : null}
      {release.problem ? (
        <Text style={{ fontSize: 12, color: status.stuck.softFg }}>{release.problem}</Text>
      ) : null}
    </View>
  )
}
