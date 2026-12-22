import { Pressable, Text, View } from 'react-native'
import {
  DEPLOYMENT_SHOW_IN_FINDER,
  type DeploymentOutputFileView,
  type DeploymentRevealState,
} from '../../../headless'
import { nativeRadii } from '../../../tokens/native'
import { useNativeTheme } from '../../hooks/useNativeTheme'
import { IconFile, IconFolder } from '../../icons'

export type DeploymentOutputFilesProps = {
  files: DeploymentOutputFileView[]
  onReveal: (file: DeploymentOutputFileView) => void
  revealOf: (file: DeploymentOutputFileView) => DeploymentRevealState | undefined
}

/** Native peer of web's `DeploymentOutputFiles`: one line per built file, each shown in Finder on a press. */
export default function DeploymentOutputFiles({
  files,
  onReveal,
  revealOf,
}: DeploymentOutputFilesProps) {
  const { theme, status } = useNativeTheme()
  if (files.length === 0) return null
  return (
    <View style={{ gap: 4, marginTop: 4 }}>
      {files.map((file) => {
        const state = revealOf(file)
        const shown = state !== undefined && 'shown' in state
        return (
          <View key={file.path} style={{ gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <IconFile size={14} color={theme.text.muted} />
              <Pressable
                accessibilityRole="link"
                accessibilityHint={file.path}
                onPress={() => onReveal(file)}
                style={{ flexShrink: 1 }}
              >
                <Text numberOfLines={1} style={{ fontSize: 12, color: theme.accent.primary }}>
                  {file.name}
                </Text>
              </Pressable>
              <Text style={{ fontSize: 11.5, color: theme.text.muted }}>{file.size}</Text>
              <View style={{ flex: 1 }} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={DEPLOYMENT_SHOW_IN_FINDER}
                accessibilityState={{ selected: shown }}
                onPress={() => onReveal(file)}
                style={{
                  width: 28,
                  height: 28,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderRadius: nativeRadii[2],
                  borderColor: shown ? theme.accent.primary : theme.border.default,
                }}
              >
                <IconFolder size={14} />
              </Pressable>
            </View>
            {state && 'error' in state ? (
              <Text style={{ paddingLeft: 22, fontSize: 11.5, color: status.stuck.softFg }}>
                {state.error}
              </Text>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
