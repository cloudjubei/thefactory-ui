import { Linking, Pressable, Text, View } from 'react-native'
import type { DeploymentReleaseCardView } from '../../../headless'
import { nativeFontFamilies, nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'

/** Native peer of web's `DeploymentReleaseCard`: what a publish step put on npm. */
export default function DeploymentReleaseCard({ release }: { release: DeploymentReleaseCardView }) {
  const { theme } = useNativeTheme()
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
        <Text
          style={{
            fontFamily: nativeFontFamilies.mono,
            fontSize: 12.5,
            fontWeight: '600',
            color: theme.text.primary,
          }}
        >
          {release.title}
        </Text>
        <View
          style={{
            borderWidth: 1,
            borderColor: theme.border.default,
            borderRadius: nativeRadii.round,
            paddingHorizontal: 6,
            paddingVertical: 1,
          }}
        >
          <Text style={{ fontSize: 10.5, color: theme.text.secondary }}>{release.tag}</Text>
        </View>
        {release.url ? (
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(release.url!)}>
            <Text style={{ fontSize: 11.5, color: theme.text.secondary }}>
              {release.urlLabel ?? release.url} ↗
            </Text>
          </Pressable>
        ) : null}
      </View>
      {release.line ? (
        <Text style={{ fontSize: 12, color: theme.text.muted }}>{release.line}</Text>
      ) : null}
    </View>
  )
}
